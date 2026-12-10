import { existsSync, rmSync } from 'node:fs';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { ThemeProvider } from '../src/components/ThemeProvider';
import { FEST_PRESETS } from '../src/features/pipeline/prompts';
import {
  buildFestPdf,
  downloadFestPdf,
} from '../src/features/run-sheet/exportRunSheet';
import {
  buildFestIcsContent,
  downloadFestIcs,
} from '../src/features/run-sheet/shareAndCalendar';
import {
  runDemoCoordinator,
  runDemoPlanner,
} from '../src/features/pipeline/backupEngine';

async function expectNoAxeViolations(container: HTMLElement): Promise<void> {
  const results = await axe.run(container, {
    rules: {
      'color-contrast': { enabled: true },
    },
  });
  expect(results.violations).toEqual([]);
}

describe('FestFlow UI dashboard, sidebar navigation, exports, and accessibility', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ configured: false, defaultProvider: null }),
      })
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('navigates all sidebar sections, updates state, toggles Night Mode, and passes axe in both themes', async () => {
    const { container } = render(
      <ThemeProvider>
        <App />
      </ThemeProvider>
    );

    expect(
      screen.getByRole('heading', { name: /Fest Control Center/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/1\. Planner Agent/i)).toBeInTheDocument();
    expect(screen.getByText(/2\. Volunteer Coordinator/i)).toBeInTheDocument();
    await expectNoAxeViolations(container);

    // 1. Toggle Night Mode from Sidebar button and verify .dark active
    fireEvent.click(screen.getByRole('button', { name: /Night Mode/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    await expectNoAxeViolations(container);

    // 2. Navigate to Run Sheet view (lazy-loaded)
    fireEvent.click(screen.getByRole('button', { name: /^Run Sheet/i }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Day-of Run Sheet/i })
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/Live Now/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Add Run Slot/i }));
    fireEvent.change(screen.getByLabelText(/Block Title/i), {
      target: { value: 'Midnight Demo Jury Sync' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Slot/i }));
    expect(screen.getByText(/Midnight Demo Jury Sync/i)).toBeInTheDocument();

    // 3. Navigate to Volunteers view
    fireEvent.click(screen.getByRole('button', { name: /^Volunteers/i }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Volunteer & Team Assignment Board/i })
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Assign Volunteer/i }));
    fireEvent.change(screen.getByLabelText(/Student Name/i), {
      target: { value: 'Zoya Khan' },
    });
    fireEvent.change(screen.getByLabelText(/Role \/ Duty/i), {
      target: { value: 'Judge Escort' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add to Roster/i }));
    expect(screen.getByText(/Zoya Khan/i)).toBeInTheDocument();

    // 4. Navigate to Sponsors view
    fireEvent.click(screen.getByRole('button', { name: /^Sponsors/i }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /^Sponsor Tracker$/i })
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Add Sponsor/i }));
    fireEvent.change(screen.getByLabelText(/Sponsor Name/i), {
      target: { value: 'CampusCloud Pro' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Deal/i }));
    expect(screen.getByText(/CampusCloud Pro/i)).toBeInTheDocument();

    // 5. Navigate to Estimator view
    fireEvent.click(screen.getByRole('button', { name: /^Estimator/i }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', {
          name: /Registration Estimator & City Benchmarks/i,
        })
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Cultural Fest & Pro-Show/i }));
    expect(screen.getByText(/Recommended Volunteers/i)).toBeInTheDocument();

    // 6. Navigate to Prompts & Export view
    fireEvent.click(screen.getByRole('button', { name: /Prompts & Export/i }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Agent Prompts & Exports/i })
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/Stage 1 — Fest Planner/i)).toBeInTheDocument();
    expect(screen.getByText(/Stage 2 — Volunteer Coordinator/i)).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('generates valid ICS and PDF exports cleanly', () => {
    const brief = FEST_PRESETS[0].brief;
    const p = runDemoPlanner(brief);
    const c = runDemoCoordinator(brief, p);
    const state = {
      brief,
      plannerSummary: p.summary,
      coordinatorSummary: c.summary,
      runSheet: p.runSheet.map((s, i) => ({
        ...s,
        id: `s-${i}`,
        status: 'upcoming' as const,
      })),
      permissions: p.permissions.map((pm, i) => ({
        ...pm,
        id: `pm-${i}`,
        status: 'pending' as const,
      })),
      sponsors: p.sponsors.map((sp, i) => ({ ...sp, id: `sp-${i}` })),
      volunteerTeams: c.volunteerTeams.map((v, i) => ({
        ...v,
        id: `v-${i}`,
        status: 'assigned' as const,
      })),
      briefingNotes: c.briefingNotes,
      reviews: [],
      healthScore: 100,
      usedDemoFallback: true,
    };

    const ics = buildFestIcsContent(brief, state.runSheet);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain(brief.festName);

    const createUrl = vi.fn(() => 'blob:fest-ics');
    const revokeUrl = vi.fn();
    vi.stubGlobal('URL', { createObjectURL: createUrl, revokeObjectURL: revokeUrl });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    downloadFestIcs(brief, state.runSheet);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeUrl).toHaveBeenCalledWith('blob:fest-ics');

    const pdf = buildFestPdf(state);
    expect(pdf.output('arraybuffer').byteLength).toBeGreaterThan(1500);

    const expectedPdfName = 'hackcampus-2026-dossier.pdf';
    try {
      downloadFestPdf(state);
      expect(existsSync(expectedPdfName)).toBe(true);
    } finally {
      rmSync(expectedPdfName, { force: true });
    }
  });
});
