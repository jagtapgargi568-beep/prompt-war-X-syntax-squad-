import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import axe from 'axe-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as chatClient from '../src/api/chatClient';
import { App } from '../src/App';
import { ThemeProvider } from '../src/components/ThemeProvider';
import { buildDefaultPlan } from '../src/lib/utsav-math';

describe('Shubh Utsav chatbot, guest list, budget calculator, and invite generator', () => {
  beforeEach(() => {
    window.localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });

  it('opens chat from landing hero, streams mocked AI reply, updates plan tabs, and passes axe', async () => {
    const spy = vi
      .spyOn(chatClient, 'streamChatReply')
      .mockImplementation(async (params) => {
        params.onToken('Sure! ');
        params.onToken('Here is your Haldi plan for 150 guests.');
        params.onPlan(
          buildDefaultPlan({
            eventType: 'haldi',
            guests: 150,
            perPlateLimitInr: 500,
          })
        );
      });

    const { container } = render(
      <ThemeProvider>
        <App />
      </ThemeProvider>
    );

    // Landing hero -> Start planning opens chat workspace
    fireEvent.click(screen.getByRole('button', { name: /Start planning/i }));
    expect(
      screen.getByRole('region', { name: /Shubh Utsav planning assistant/i })
    ).toBeInTheDocument();

    // Quick reply chip triggers mocked streaming chat
    fireEvent.click(screen.getByRole('button', { name: /Plan a haldi/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Here is your Haldi plan for 150 guests\./i)
      ).toBeInTheDocument();
    });
    expect(spy).toHaveBeenCalledTimes(1);

    // Guest List tab: add a guest
    fireEvent.click(screen.getByRole('tab', { name: /Guests/i }));
    fireEvent.change(screen.getByLabelText(/Add Family \/ Guest/i), {
      target: { value: 'Kapoor Family' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add Guest/i }));
    expect(screen.getByText(/Kapoor Family/i)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /^pending$/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /Remove Kapoor Family/i }));
    expect(screen.queryByText(/Kapoor Family/i)).not.toBeInTheDocument();

    // Budget Calculator tab: update per-plate limit
    fireEvent.click(screen.getByRole('tab', { name: /Budget/i }));
    const plateInput = screen.getByLabelText(/Per Plate/i);
    fireEvent.change(plateInput, { target: { value: '450' } });
    expect((plateInput as HTMLInputElement).value).toBe('450');

    // Invite Generator tab: update host family & copy
    fireEvent.click(screen.getByRole('tab', { name: /Invite/i }));
    fireEvent.change(screen.getByLabelText(/Host Family/i), {
      target: { value: 'The Mehta Family' },
    });
    expect(screen.getByText(/The Mehta Family joyfully invite/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Copy WhatsApp Invitation/i }));
    expect(screen.getByText(/Invitation Copied/i)).toBeInTheDocument();

    // New chat clears back to welcome message
    fireEvent.click(screen.getByRole('button', { name: /New chat/i }));
    expect(
      screen.queryByText(/Here is your Haldi plan for 150 guests\./i)
    ).not.toBeInTheDocument();

    const axeResults = await axe.run(container);
    expect(axeResults.violations).toHaveLength(0);
  });
});
