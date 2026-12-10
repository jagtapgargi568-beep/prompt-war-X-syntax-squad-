import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { buildInviteText } from '../../lib/utsav-math';
import type { InviteConfig } from '../chat/types';

interface InviteGeneratorPanelProps {
  invite: InviteConfig;
  onChangeInvite: React.Dispatch<React.SetStateAction<InviteConfig>>;
}

/** Warm Indian family invitation builder with live preview and one-tap copy. */
export function InviteGeneratorPanel({
  invite,
  onChangeInvite,
}: InviteGeneratorPanelProps): React.JSX.Element {
  const [copied, setCopied] = useState(false);
  const previewText = useMemo(() => buildInviteText(invite), [invite]);

  const handleCopy = async (): Promise<void> => {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(previewText);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="inv-hosts"
            className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]"
          >
            Host Family
          </label>
          <input
            id="inv-hosts"
            type="text"
            value={invite.hostNames}
            onChange={(e) =>
              onChangeInvite((prev) => ({ ...prev, hostNames: e.target.value }))
            }
            className="min-h-[38px] w-full rounded-xl border border-black/10 bg-[var(--surface-2)] px-3 text-xs dark:border-white/10"
          />
        </div>
        <div>
          <label
            htmlFor="inv-title"
            className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]"
          >
            Event Title
          </label>
          <input
            id="inv-title"
            type="text"
            value={invite.eventTitle}
            onChange={(e) =>
              onChangeInvite((prev) => ({ ...prev, eventTitle: e.target.value }))
            }
            className="min-h-[38px] w-full rounded-xl border border-black/10 bg-[var(--surface-2)] px-3 text-xs dark:border-white/10"
          />
        </div>
        <div>
          <label
            htmlFor="inv-date"
            className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]"
          >
            Date
          </label>
          <input
            id="inv-date"
            type="text"
            value={invite.date}
            onChange={(e) =>
              onChangeInvite((prev) => ({ ...prev, date: e.target.value }))
            }
            className="min-h-[38px] w-full rounded-xl border border-black/10 bg-[var(--surface-2)] px-3 text-xs dark:border-white/10"
          />
        </div>
        <div>
          <label
            htmlFor="inv-dress"
            className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]"
          >
            Dress Code
          </label>
          <input
            id="inv-dress"
            type="text"
            value={invite.dressCode}
            onChange={(e) =>
              onChangeInvite((prev) => ({ ...prev, dressCode: e.target.value }))
            }
            className="min-h-[38px] w-full rounded-xl border border-black/10 bg-[var(--surface-2)] px-3 text-xs dark:border-white/10"
          />
        </div>
        <div className="sm:col-span-2">
          <label
            htmlFor="inv-venue"
            className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]"
          >
            Venue
          </label>
          <input
            id="inv-venue"
            type="text"
            value={invite.venue}
            onChange={(e) =>
              onChangeInvite((prev) => ({ ...prev, venue: e.target.value }))
            }
            className="min-h-[38px] w-full rounded-xl border border-black/10 bg-[var(--surface-2)] px-3 text-xs dark:border-white/10"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-black/5 bg-[var(--surface-2)] p-4 dark:border-white/10">
        <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed">
          {previewText}
        </pre>
      </div>

      <button
        type="button"
        onClick={() => void handleCopy()}
        className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-4 text-xs font-semibold text-white transition hover:opacity-90"
      >
        {copied ? (
          <Check className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Copy className="h-4 w-4" aria-hidden="true" />
        )}
        {copied ? 'Invitation Copied' : 'Copy WhatsApp Invitation'}
      </button>
    </div>
  );
}
