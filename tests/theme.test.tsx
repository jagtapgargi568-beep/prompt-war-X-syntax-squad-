import { act, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ResultScreen } from '../src/components/ResultScreen';
import { StartScreen } from '../src/components/StartScreen';
import { ThemeProvider } from '../src/components/ThemeProvider';
import { ThemeToggle } from '../src/components/ThemeToggle';
import { WorkingScreen } from '../src/components/WorkingScreen';
import { SAMPLE_EVENTS } from '../src/engine/prompts';
import {
  applyThemeClass,
  DEFAULT_THEME,
  DONUT_PALETTE,
  getNextTheme,
  isThemePreference,
  readStoredTheme,
  resolveTheme,
  THEME_STORAGE_KEY,
  writeStoredTheme,
} from '../src/lib/theme';

interface MockMediaQueryList {
  matches: boolean;
  media: string;
  addEventListener: (event: string, cb: () => void) => void;
  removeEventListener: (event: string, cb: () => void) => void;
  triggerChange: (nextMatches: boolean) => void;
}

function installMatchMediaMock(initialMatches: boolean): MockMediaQueryList {
  const listeners = new Set<() => void>();
  const mock: MockMediaQueryList = {
    matches: initialMatches,
    media: '(prefers-color-scheme: dark)',
    addEventListener: (_event: string, cb: () => void) => {
      listeners.add(cb);
    },
    removeEventListener: (_event: string, cb: () => void) => {
      listeners.delete(cb);
    },
    triggerChange: (nextMatches: boolean) => {
      mock.matches = nextMatches;
      listeners.forEach((cb) => cb());
    },
  };

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockReturnValue(mock),
  });
  return mock;
}

async function expectNoAxeViolations(container: HTMLElement): Promise<void> {
  const results = await axe.run(container, {
    rules: {
      'color-contrast': { enabled: true },
    },
  });
  expect(results.violations).toEqual([]);
}

describe('Theme utilities (src/lib/theme.ts)', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    document.documentElement.style.colorScheme = '';
  });

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    });
  });

  it('validates ThemePreference values and cycles System -> Light -> Dark -> System', () => {
    expect(isThemePreference('light')).toBe(true);
    expect(isThemePreference('dark')).toBe(true);
    expect(isThemePreference('system')).toBe(true);
    expect(isThemePreference('sepia')).toBe(false);
    expect(isThemePreference(null)).toBe(false);

    expect(getNextTheme('system')).toBe('light');
    expect(getNextTheme('light')).toBe('dark');
    expect(getNextTheme('dark')).toBe('system');
  });

  it('reads and writes theme preference safely in localStorage', () => {
    expect(readStoredTheme()).toBe(DEFAULT_THEME);

    window.localStorage.setItem(THEME_STORAGE_KEY, 'invalid-mode');
    expect(readStoredTheme()).toBe('system');

    writeStoredTheme('dark');
    expect(readStoredTheme()).toBe('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('resolves system theme against matchMedia and toggles .dark class on <html>', () => {
    installMatchMediaMock(true);
    expect(resolveTheme('system')).toBe('dark');
    expect(resolveTheme('light')).toBe('light');
    expect(resolveTheme('dark')).toBe('dark');

    applyThemeClass('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe('dark');

    applyThemeClass('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe('light');
  });
});

describe('ThemeProvider & ThemeToggle integration', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    });
  });

  it('defaults to System, cycles System -> Light -> Dark -> System, and updates localStorage + DOM', () => {
    const media = installMatchMediaMock(false);

    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );

    const toggle = screen.getByRole('button', {
      name: /Theme: System \(active: light\)/i,
    });
    expect(toggle).toHaveTextContent('System');
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    // OS switches to dark while in system mode
    act(() => {
      media.triggerChange(true);
    });
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(toggle).toHaveAttribute(
      'aria-label',
      'Theme: System (active: dark). Switch theme'
    );

    // Click 1: System -> Light
    fireEvent.click(toggle);
    expect(toggle).toHaveTextContent('Light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    // Click 2: Light -> Dark
    fireEvent.click(toggle);
    expect(toggle).toHaveTextContent('Dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    // Click 3: Dark -> System (back to active: dark because media.matches is true)
    fireEvent.click(toggle);
    expect(toggle).toHaveTextContent('System');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('system');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('passes axe accessibility checks in dark mode across StartScreen, WorkingScreen, and ResultScreen', async () => {
    installMatchMediaMock(true);
    writeStoredTheme('dark');

    const input = SAMPLE_EVENTS[0].input;
    const approved = {
      schedule: [
        { start: '08:00', end: '09:00', title: 'Setup & Soundcheck', owner: 'Ops' },
        { start: '09:00', end: '12:00', title: 'Opening & Sprint', owner: 'Lead' },
      ],
      budget: [
        { category: 'Venue & Food', amount: 162000, note: 'Catering + hall' },
        { category: 'Contingency Reserve', amount: 18000, note: '10% reserve' },
      ],
      checklist: [{ task: 'Lock venue', owner: 'Ops Lead', due: input.date }],
    };

    const startView = render(
      <ThemeProvider>
        <ThemeToggle />
        <StartScreen
          input={input}
          engineMode="demo_backup"
          savedPlans={[]}
          onChange={vi.fn()}
          onStart={vi.fn()}
          onOpenSaved={vi.fn()}
          onDeleteSaved={vi.fn()}
        />
      </ThemeProvider>
    );
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    const startThemeBtn = screen.getByRole('button', { name: /Light Mode/i });
    fireEvent.click(startThemeBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /Night Mode/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    await expectNoAxeViolations(startView.container);
    startView.unmount();

    const workingView = render(
      <ThemeProvider>
        <WorkingScreen
          input={input}
          engineMode="demo_backup"
          activeAgent="workhorse"
          agentMessages={{
            mastermind: 'Plan broken into 3 steps',
            workhorse: 'Building schedule',
            devils_advocate: 'Standby',
          }}
          steps={[
            {
              id: 'schedule',
              title: 'Schedule',
              instruction: 'Plan day',
              rules: ['No overlaps'],
              round: 1,
              maxRounds: 3,
              status: 'working',
              needsHumanAttention: false,
            },
          ]}
          events={[
            {
              agent: 'workhorse',
              step: 'schedule',
              round: 1,
              status: 'working',
              message: 'Drafting schedule',
              time: '10:00:00',
            },
          ]}
          health={{ score: 78, delta: 12, reason: 'In progress' }}
          isRunning={true}
          onAbort={vi.fn()}
        />
      </ThemeProvider>
    );
    await expectNoAxeViolations(workingView.container);
    workingView.unmount();

    const resultView = render(
      <ThemeProvider>
        <ResultScreen
          input={input}
          engineMode="demo_backup"
          approved={approved}
          flaggedSteps={[]}
          mistakes={[
            {
              id: 'm1',
              stepId: 'schedule',
              stepTitle: 'Schedule',
              round: 1,
              source: 'code_checks',
              severity: 'critical',
              problem: 'Overlap',
              fix: 'Shift block',
              status: 'fixed',
            },
          ]}
          events={[]}
          health={{ score: 100, delta: 22, reason: 'All passed' }}
          checkedTasks={{}}
          isFinalApproved={false}
          onToggleTask={vi.fn()}
          onUpdateApproved={vi.fn()}
          onApplyWhatIfScale={vi.fn()}
          onApprove={vi.fn()}
          onRequestRevision={vi.fn()}
          onPlanAnother={vi.fn()}
        />
      </ThemeProvider>
    );

    fireEvent.click(screen.getByRole('tab', { name: /Budget/i }));
    const trackCircle = resultView.container.querySelector(
      `circle[stroke="${DONUT_PALETTE.dark.track}"]`
    );
    expect(trackCircle).not.toBeNull();
    await expectNoAxeViolations(resultView.container);
  });
});
