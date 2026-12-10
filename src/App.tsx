import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AlertCircle, Menu } from 'lucide-react';
import { OverviewView } from './features/dashboard/OverviewView';
import { SidebarNav } from './features/dashboard/SidebarNav';
import {
  auditAndAutoRepairPlan,
  runDemoCoordinator,
  runDemoPlanner,
} from './features/pipeline/backupEngine';
import { replanOnFestChange, runFestPipeline } from './features/pipeline/orchestrator';
import { FEST_PRESETS } from './features/pipeline/prompts';
import type {
  EngineMode,
  FestBrief,
  FestPlanState,
  NavSectionId,
  PermissionStatus,
  PipelineConfig,
  PipelineEvent,
  PipelineStageStatus,
  RunSheetSlot,
  RunSlotStatus,
  SponsorDeal,
  SponsorStatus,
  VolunteerAssignment,
  VolunteerStatus,
} from './features/pipeline/types';
import { decodePlanFromHash } from './features/run-sheet/shareAndCalendar';
import { toErrorMessage } from './lib/errors';
import { estimateRegistrations } from './lib/fest-math';

const ThemeToggle = lazy(() => import('./components/ThemeToggle'));
const RunSheetView = lazy(() =>
  import('./features/run-sheet/RunSheetView').then((m) => ({ default: m.RunSheetView }))
);
const VolunteerBoardView = lazy(() =>
  import('./features/volunteers/VolunteerBoardView').then((m) => ({
    default: m.VolunteerBoardView,
  }))
);
const SponsorTrackerView = lazy(() =>
  import('./features/sponsors/SponsorTrackerView').then((m) => ({
    default: m.SponsorTrackerView,
  }))
);
const RegistrationEstimatorView = lazy(() =>
  import('./features/estimator/RegistrationEstimatorView').then((m) => ({
    default: m.RegistrationEstimatorView,
  }))
);
const PromptsExportView = lazy(() =>
  import('./features/dashboard/PromptsExportView').then((m) => ({
    default: m.PromptsExportView,
  }))
);

function buildInitialPlanState(brief: FestBrief): FestPlanState {
  if (typeof window !== 'undefined' && window.location.hash.startsWith('#plan=')) {
    const shared = decodePlanFromHash(window.location.hash);
    if (shared) return shared;
  }

  const planner = runDemoPlanner(brief);
  const coordinator = runDemoCoordinator(brief, planner);
  const audited = auditAndAutoRepairPlan(brief, planner, coordinator);

  return {
    brief,
    plannerSummary: audited.planner.summary,
    coordinatorSummary: audited.coordinator.summary,
    runSheet: audited.planner.runSheet.map((s, idx) => ({
      ...s,
      id: `slot-${idx + 1}`,
      status: idx === 0 ? 'live' : 'upcoming',
    })),
    permissions: audited.planner.permissions.map((p, idx) => ({
      ...p,
      id: `perm-${idx + 1}`,
      status: idx === 0 ? 'submitted' : 'pending',
    })),
    sponsors: audited.planner.sponsors.map((sp, idx) => ({
      ...sp,
      id: `sp-${idx + 1}`,
    })),
    volunteerTeams: audited.coordinator.volunteerTeams.map((v, idx) => ({
      ...v,
      id: `vol-${idx + 1}`,
      status: idx < 2 ? 'active' : 'assigned',
    })),
    briefingNotes: audited.coordinator.briefingNotes,
    reviews: audited.reviews,
    healthScore: audited.healthScore,
    usedDemoFallback: true,
  };
}

function ViewFallback(): React.JSX.Element {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-slate-300">
      Loading workspace module...
    </div>
  );
}

/** Root FestFlow dashboard controller coordinating 2-stage planning, Critic audit, and feature views. */
export function App(): React.JSX.Element {
  const initialBrief = FEST_PRESETS[0].brief;
  const [planState, setPlanState] = useState<FestPlanState>(() =>
    buildInitialPlanState(initialBrief)
  );
  const [brief, setBrief] = useState<FestBrief>(() => planState.brief);
  const [activeSection, setActiveSection] = useState<NavSectionId>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pipelineConfig, setPipelineConfig] = useState<PipelineConfig>({
    mode: 'demo_backup',
    provider: 'gemini',
    model: 'gemini-2.5-flash',
  });
  const [plannerStatus, setPlannerStatus] = useState<PipelineStageStatus>('done');
  const [coordinatorStatus, setCoordinatorStatus] =
    useState<PipelineStageStatus>('done');
  const [criticStatus, setCriticStatus] = useState<PipelineStageStatus>('done');
  const [events, setEvents] = useState<PipelineEvent[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch('/api/agent')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: { configured?: boolean; defaultProvider?: 'gemini' | 'openai' } | null
        ) => {
          if (!mounted || !data?.configured || !data.defaultProvider) return;
          const provider = data.defaultProvider;
          setPipelineConfig({
            mode: 'server_live',
            provider,
            model: provider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini',
          });
        }
      )
      .catch(() => {
        // Offline / static preview safely keeps Demo Mode active
      });
    return () => {
      mounted = false;
      abortRef.current?.abort();
    };
  }, []);

  const handlePipelineEvent = useCallback((ev: PipelineEvent): void => {
    setEvents((prev) => [...prev, ev]);
    if (ev.stage === 'planner') setPlannerStatus(ev.status);
    if (ev.stage === 'coordinator') setCoordinatorStatus(ev.status);
    if (ev.stage === 'critic') setCriticStatus(ev.status);
  }, []);

  const handleRunPipeline = useCallback(
    async (briefOverride?: FestBrief): Promise<void> => {
      const targetBrief = briefOverride ?? brief;
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      setErrorMsg(null);
      setIsRunning(true);
      setPlannerStatus('running');
      setCoordinatorStatus('idle');
      setCriticStatus('idle');
      setEvents([]);

      try {
        const result = await runFestPipeline(
          targetBrief,
          pipelineConfig,
          handlePipelineEvent,
          ctrl.signal
        );
        setPlanState(result);
        setPlannerStatus('done');
        setCoordinatorStatus('done');
        setCriticStatus('done');
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setPlannerStatus('error');
        setErrorMsg(toErrorMessage(err, 'Unable to run FestFlow pipeline.'));
      } finally {
        setIsRunning(false);
      }
    },
    [brief, pipelineConfig, handlePipelineEvent]
  );

  const handleReplanChange = useCallback(
    async (changeText: string): Promise<void> => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      setErrorMsg(null);
      setIsRunning(true);
      setPlannerStatus('running');
      setCoordinatorStatus('idle');
      setCriticStatus('idle');
      setEvents([]);

      try {
        const nextState = await replanOnFestChange(
          planState,
          changeText,
          pipelineConfig,
          handlePipelineEvent,
          ctrl.signal
        );
        setBrief(nextState.brief);
        setPlanState(nextState);
        setPlannerStatus('done');
        setCoordinatorStatus('done');
        setCriticStatus('done');
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setErrorMsg(toErrorMessage(err, 'Unable to replan after change.'));
      } finally {
        setIsRunning(false);
      }
    },
    [planState, pipelineConfig, handlePipelineEvent]
  );

  const handleUpdateBrief = useCallback((next: FestBrief): void => {
    setBrief(next);
    setPlanState((prev) => ({ ...prev, brief: next }));
  }, []);

  const handleCyclePermission = useCallback((id: string): void => {
    const order: PermissionStatus[] = ['pending', 'submitted', 'approved'];
    setPlanState((prev) => ({
      ...prev,
      permissions: prev.permissions.map((p) =>
        p.id === id
          ? { ...p, status: order[(order.indexOf(p.status) + 1) % order.length] }
          : p
      ),
    }));
  }, []);

  const handleCycleSlotStatus = useCallback((id: string): void => {
    const order: RunSlotStatus[] = ['upcoming', 'live', 'done'];
    setPlanState((prev) => ({
      ...prev,
      runSheet: prev.runSheet.map((s) =>
        s.id === id
          ? { ...s, status: order[(order.indexOf(s.status) + 1) % order.length] }
          : s
      ),
    }));
  }, []);

  const handleSetLiveSlot = useCallback((id: string): void => {
    setPlanState((prev) => ({
      ...prev,
      runSheet: prev.runSheet.map((s) => ({
        ...s,
        status: s.id === id ? 'live' : s.status === 'live' ? 'done' : s.status,
      })),
    }));
  }, []);

  const handleAddSlot = useCallback(
    (slot: Omit<RunSheetSlot, 'id' | 'status'>): void => {
      setPlanState((prev) => ({
        ...prev,
        runSheet: [
          ...prev.runSheet,
          { ...slot, id: `slot-${Date.now()}`, status: 'upcoming' },
        ],
      }));
    },
    []
  );

  const handleCycleVolunteerStatus = useCallback((id: string): void => {
    const order: VolunteerStatus[] = ['assigned', 'active', 'completed'];
    setPlanState((prev) => ({
      ...prev,
      volunteerTeams: prev.volunteerTeams.map((v) =>
        v.id === id
          ? { ...v, status: order[(order.indexOf(v.status) + 1) % order.length] }
          : v
      ),
    }));
  }, []);

  const handleAddVolunteer = useCallback(
    (item: Omit<VolunteerAssignment, 'id' | 'status'>): void => {
      setPlanState((prev) => ({
        ...prev,
        volunteerTeams: [
          ...prev.volunteerTeams,
          { ...item, id: `vol-${Date.now()}`, status: 'assigned' },
        ],
      }));
    },
    []
  );

  const handleCycleSponsorStatus = useCallback((id: string): void => {
    const order: SponsorStatus[] = ['pledged', 'confirmed', 'paid'];
    setPlanState((prev) => ({
      ...prev,
      sponsors: prev.sponsors.map((sp) =>
        sp.id === id
          ? { ...sp, status: order[(order.indexOf(sp.status) + 1) % order.length] }
          : sp
      ),
    }));
  }, []);

  const handleAddSponsor = useCallback((deal: Omit<SponsorDeal, 'id'>): void => {
    setPlanState((prev) => ({
      ...prev,
      sponsors: [...prev.sponsors, { ...deal, id: `sp-${Date.now()}` }],
    }));
  }, []);

  const est = useMemo(
    () =>
      estimateRegistrations({
        category: brief.category,
        campusReach: brief.campusReach,
        ticketPriceInr: brief.ticketPriceInr,
        teamSizeAvg: brief.teamSizeAvg,
        expectedFootfall: brief.expectedFootfall,
      }),
    [brief]
  );

  const toggleMode = useCallback((): void => {
    const nextMode: EngineMode =
      pipelineConfig.mode === 'demo_backup' ? 'server_live' : 'demo_backup';
    setPipelineConfig((prev) => ({ ...prev, mode: nextMode }));
  }, [pipelineConfig.mode]);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-slate-50">
      <a
        href="#festflow-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
      >
        Skip to workspace content
      </a>

      <SidebarNav
        activeSection={activeSection}
        mobileOpen={mobileOpen}
        engineMode={pipelineConfig.mode}
        counts={{
          runSheet: planState.runSheet.length,
          volunteers: planState.volunteerTeams.length,
          sponsors: planState.sponsors.length,
          estimatedRegistrations: est.estimatedRegistrations,
        }}
        onSelectSection={setActiveSection}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:text-slate-200 dark:hover:bg-zinc-800 lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div>
              <h1 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                {brief.festName}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {brief.collegeName} · {brief.date}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMode}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-slate-200 dark:hover:bg-zinc-700"
            >
              {pipelineConfig.mode === 'demo_backup' ? 'Mode: Demo' : 'Mode: Live AI'}
            </button>

            <Suspense
              fallback={
                <span
                  aria-hidden="true"
                  className="inline-block min-h-[38px] min-w-[100px] rounded-xl border border-slate-200 bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900"
                />
              }
            >
              <ThemeToggle />
            </Suspense>
          </div>
        </header>

        <main id="festflow-main" className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          {errorMsg && (
            <div
              role="alert"
              className="mb-5 flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {errorMsg}
            </div>
          )}

          {activeSection === 'overview' && (
            <OverviewView
              brief={brief}
              planState={planState}
              plannerStatus={plannerStatus}
              coordinatorStatus={coordinatorStatus}
              criticStatus={criticStatus}
              events={events}
              isRunning={isRunning}
              onUpdateBrief={handleUpdateBrief}
              onRunPipeline={handleRunPipeline}
              onReplanChange={handleReplanChange}
              onCyclePermission={handleCyclePermission}
              onNavigate={setActiveSection}
            />
          )}

          <Suspense fallback={<ViewFallback />}>
            {activeSection === 'run_sheet' && (
              <RunSheetView
                brief={brief}
                slots={planState.runSheet}
                volunteers={planState.volunteerTeams}
                onCycleSlotStatus={handleCycleSlotStatus}
                onSetLiveSlot={handleSetLiveSlot}
                onAddSlot={handleAddSlot}
              />
            )}
            {activeSection === 'volunteers' && (
              <VolunteerBoardView
                volunteers={planState.volunteerTeams}
                briefingNotes={planState.briefingNotes}
                venues={brief.venues}
                onCycleStatus={handleCycleVolunteerStatus}
                onAddVolunteer={handleAddVolunteer}
              />
            )}
            {activeSection === 'sponsors' && (
              <SponsorTrackerView
                sponsors={planState.sponsors}
                budgetInr={brief.budgetInr}
                onCycleStatus={handleCycleSponsorStatus}
                onAddSponsor={handleAddSponsor}
              />
            )}
            {activeSection === 'estimator' && (
              <RegistrationEstimatorView
                brief={brief}
                currentVolunteersCount={planState.volunteerTeams.length}
                onUpdateBrief={handleUpdateBrief}
              />
            )}
            {activeSection === 'prompts' && <PromptsExportView planState={planState} />}
          </Suspense>
        </main>
      </div>
    </div>
  );
}

export default App;
