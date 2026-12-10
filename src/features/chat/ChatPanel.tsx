import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Send, Sparkles } from 'lucide-react';
import type { ChatMessage } from './types';

interface ChatPanelProps {
  messages: ChatMessage[];
  isStreaming: boolean;
  error: string | null;
  onSend: (text: string) => void;
  onRetry: () => void;
  onNewChat: () => void;
  onOpenPlanMobile?: () => void;
}

const QUICK_REPLIES = [
  'Plan a haldi',
  'Guest list for 150',
  'Veg menu under ₹500/plate',
];

/** Accessible streaming chat assistant with quick-reply chips, typing indicator, and auto-scroll. */
export function ChatPanel({
  messages,
  isStreaming,
  error,
  onSend,
  onRetry,
  onNewChat,
  onOpenPlanMobile,
}: ChatPanelProps): React.JSX.Element {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isStreaming]);

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;
    onSend(input);
    setInput('');
    inputRef.current?.focus();
  };

  return (
    <section
      aria-label="Shubh Utsav planning assistant"
      className="apple-card flex h-[calc(100vh-11rem)] min-h-[480px] flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between border-b border-black/5 px-5 py-3.5 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent)] text-white">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold tracking-tight">
              Shubh Utsav Assistant
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Ask about rituals, ₹ budgets, guest counts, or menus
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onOpenPlanMobile && (
            <button
              type="button"
              onClick={onOpenPlanMobile}
              className="min-h-[38px] rounded-full border border-black/10 px-3.5 text-xs font-medium transition hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10 lg:hidden"
            >
              View Plan
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onNewChat();
              inputRef.current?.focus();
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-black/10 px-3.5 text-xs font-medium transition hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            New chat
          </button>
        </div>
      </div>

      <div
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[var(--accent)] text-white'
                  : 'bg-[var(--surface-2)] text-[var(--text)]'
              }`}
            >
              {msg.content || (isStreaming ? 'Thinking...' : '')}
            </div>
          </div>
        ))}

        {isStreaming && (
          <div
            aria-label="Assistant is typing"
            className="inline-flex items-center gap-1.5 rounded-2xl bg-[var(--surface-2)] px-4 py-2.5 text-xs text-[var(--text-muted)]"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]" />
            <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)] [animation-delay:150ms]" />
            <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)] [animation-delay:300ms]" />
            <span className="ml-1">Crafting your celebration plan...</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <div
          role="alert"
          className="mx-5 mb-2 flex items-center justify-between gap-2 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-200"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      )}

      <div className="border-t border-black/5 px-5 pb-4 pt-3 dark:border-white/10">
        <div className="mb-3 flex flex-wrap gap-2" aria-label="Suggested prompts">
          {QUICK_REPLIES.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={isStreaming}
              onClick={() => onSend(chip)}
              className="min-h-[36px] rounded-full border border-black/10 bg-[var(--surface-2)] px-3.5 py-1 text-xs font-medium transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50 dark:border-white/10"
            >
              {chip}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <label htmlFor="utsav-chat-input" className="sr-only">
            Message Shubh Utsav assistant
          </label>
          <input
            ref={inputRef}
            id="utsav-chat-input"
            type="text"
            maxLength={800}
            placeholder="Describe your event, city, guests, or budget..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="min-h-[44px] flex-1 rounded-full border border-black/10 bg-[var(--surface-2)] px-4 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] dark:border-white/10"
          />
          <button
            type="submit"
            disabled={isStreaming || !input.trim()}
            aria-label="Send message"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-[var(--accent)] px-4 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-45"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </section>
  );
}
