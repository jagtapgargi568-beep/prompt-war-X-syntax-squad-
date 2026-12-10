import { useState } from 'react';
import { ArrowRight, Calendar, IndianRupee, Sparkles, Users } from 'lucide-react';
import { ThemeToggle } from './components/ThemeToggle';
import { ChatPanel } from './features/chat/ChatPanel';
import { useChatPlanner } from './features/chat/useChatPlanner';
import { PlanSidePanel } from './features/plan/PlanSidePanel';

/** Root Shubh Utsav application featuring an Apple-inspired landing hero and streaming chat workspace. */
export function App(): React.JSX.Element {
  const {
    messages,
    plan,
    guests,
    invite,
    isStreaming,
    error,
    sendMessage,
    retryLast,
    startNewChat,
    updatePlanBrief,
    setGuests,
    setInvite,
  } = useChatPlanner();

  const [showWorkspace, setShowWorkspace] = useState<boolean>(
    () => messages.length > 1
  );
  const [mobilePlanOpen, setMobilePlanOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <a
        href="#shubh-utsav-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-black/5 bg-[#fbfbfd]/80 backdrop-blur-md dark:border-white/10 dark:bg-[#161617]/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setShowWorkspace(false)}
            className="inline-flex min-h-[40px] items-center gap-2 text-left"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent)] text-white">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="text-base font-semibold tracking-tight">Shubh Utsav</span>
          </button>

          <div className="flex items-center gap-2">
            {showWorkspace ? (
              <button
                type="button"
                onClick={() => setShowWorkspace(false)}
                className="min-h-[40px] rounded-full px-3.5 text-xs font-medium text-[var(--text-muted)] transition hover:text-[var(--text)]"
              >
                Overview
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowWorkspace(true)}
                className="min-h-[40px] rounded-full bg-[var(--accent)] px-4 text-xs font-semibold text-white transition hover:opacity-90"
              >
                Open Chat
              </button>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main
        id="shubh-utsav-main"
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10"
      >
        {!showWorkspace ? (
          <section className="apple-enter mx-auto max-w-3xl py-10 text-center sm:py-16">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
              Indian Family Event Planner
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-6xl">
              Shubh Utsav
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
              Plan Haldi, Mehendi, Sangeet, Weddings, and Pujas in one calm conversation
              — with live ₹ budgets, guest lists, and invites.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowWorkspace(true)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--accent)] px-7 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
              >
                Start planning
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-4 text-left sm:grid-cols-3">
              <div className="apple-card p-5">
                <Calendar className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
                <h2 className="mt-3 text-sm font-semibold">Ritual Timelines</h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  Step-by-step schedules tailored for Haldi, Sangeet, and Pujas.
                </p>
              </div>
              <div className="apple-card p-5">
                <IndianRupee
                  className="h-5 w-5 text-[var(--accent)]"
                  aria-hidden="true"
                />
                <h2 className="mt-3 text-sm font-semibold">₹ Budget &amp; Menu</h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  Per-plate catering math with Pure Veg and Jain menu ideas.
                </p>
              </div>
              <div className="apple-card p-5">
                <Users className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
                <h2 className="mt-3 text-sm font-semibold">Guests &amp; Invites</h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  Track family RSVPs and copy warm WhatsApp invitations in one tap.
                </p>
              </div>
            </div>
          </section>
        ) : (
          <div className="apple-enter grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <ChatPanel
                messages={messages}
                isStreaming={isStreaming}
                error={error}
                onSend={(text) => void sendMessage(text)}
                onRetry={() => void retryLast()}
                onNewChat={startNewChat}
                onOpenPlanMobile={() => setMobilePlanOpen(true)}
              />
            </div>
            <div className="lg:col-span-5">
              <PlanSidePanel
                plan={plan}
                guests={guests}
                invite={invite}
                isOpenMobile={mobilePlanOpen}
                onCloseMobile={() => setMobilePlanOpen(false)}
                onUpdateBrief={updatePlanBrief}
                onChangeGuests={setGuests}
                onChangeInvite={setInvite}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
