# FestFlow Architecture Diagrams

Architecture and data-flow reference derived directly from `src/features/*`, `src/lib/*`, `api/agent.ts`, and `SPEC.md`.

## 1. Agent Pipeline

`runFestPipeline()` validates `FestBrief`, executes the Planner and Volunteer Coordinator stages with Zod schema checks and deterministic validators, and falls back to `backupEngine.ts` (Offline Demo Mode) when API keys are absent or model calls fail.

```mermaid
flowchart LR
    B["FestBrief Input"] --> V0["validateFestBrief()"]
    V0 --> P["Planner Agent (schedule, permissions, sponsors)"]
    P --> Z1["PlannerOutputSchema (Zod)"]
    Z1 -->|Invalid / Missing Key| BK["Offline Demo Mode (runDemoPlanner)"]
    Z1 -->|Valid| C1["Deterministic Checks (validators.ts)"]
    C1 --> VC["Volunteer Coordinator Agent (roles, shifts)"]
    VC --> Z2["CoordinatorOutputSchema (Zod)"]
    Z2 -->|Invalid / Error| BK2["Offline Demo Coordinator (runDemoCoordinator)"]
    Z2 -->|Valid| C2["checkRunSheetAlerts & checkVolunteerAlerts"]
    C2 --> UI["Dashboard Workspace"]
    BK --> UI
    BK2 --> UI
```

## 2. System Architecture

The React + Vite frontend organizes domain views under `src/features/*`, routes LLM calls through `api/agent.ts` (or `netlify/functions/agent.ts`) to Gemini/OpenAI, stores theme preferences in `localStorage`, and shares plans via `#plan=` URL hashes.

```mermaid
flowchart TB
    BR["Browser (React 19 + Vite 6)"] --> FM["Feature Modules (run-sheet, volunteers, sponsors, estimator)"]
    FM --> OR["Orchestrator (src/features/pipeline/orchestrator.ts)"]
    OR --> API["Serverless Proxy (api/agent.ts & netlify/functions/agent.ts)"]
    API --> LLM["Gemini / OpenAI"]
    OR -.->|"Fallback"| BK["Demo Backup Engine (backupEngine.ts)"]
    BR -.->|"Theme"| LS["localStorage (festflow_theme)"]
    BR -.->|"Share link"| URL["URL Hash (#plan=...)"]
```

## 3. Generation Sequence

A full generation run validates the brief, invokes the Planner (showing one Zod JSON retry on malformed output), forwards Stage 1 output to the Volunteer Coordinator, runs deterministic alerts, and hydrates `FestPlanState` in `App.tsx`.

```mermaid
sequenceDiagram
    actor O as Organizer
    participant UI as Dashboard UI (App.tsx)
    participant OR as Orchestrator (orchestrator.ts)
    participant PL as Planner Agent
    participant VC as Volunteer Coordinator
    participant VL as Validators & Zod
    participant ST as State & URL Hash

    O->>UI: Click "Generate 2-Stage Plan"
    UI->>OR: runFestPipeline(brief, config)
    OR->>VL: validateFestBrief(brief)
    OR->>PL: callFestAgentJson(PLANNER_SYSTEM_PROMPT)
    PL-->>VL: Raw response (invalid JSON)
    VL-->>PL: Retry once for valid JSON
    PL-->>VL: Valid PlannerAgentOutput
    OR->>VC: callFestAgentJson(COORDINATOR_SYSTEM_PROMPT)
    VC-->>VL: Valid CoordinatorAgentOutput
    VL-->>OR: checkRunSheetAlerts() & checkVolunteerAlerts()
    OR-->>ST: Hydrate FestPlanState
    ST-->>UI: Render Run Sheet, Volunteers & Sponsors
```

## 4. Dashboard Navigation

`SidebarNav.tsx` switches between six sections inside `App.tsx`, while Stage 1 and Stage 2 outputs (`FestPlanState`) flow across `RunSheetView`, `VolunteerBoardView`, `SponsorTrackerView`, and `RegistrationEstimatorView`.

```mermaid
flowchart LR
    SB["SidebarNav"] --> OV["Overview & Brief (overview)"]
    SB --> RS["Run Sheet (run_sheet)"]
    SB --> VB["Volunteers (volunteers)"]
    SB --> SP["Sponsors (sponsors)"]
    SB --> ES["Estimator (estimator)"]
    SB --> PE["Prompts & Export (prompts)"]

    OV -->|"runSheet slots"| RS
    OV -->|"volunteerTeams & linkedSlotTitle"| VB
    OV -->|"sponsors deals"| SP
    OV -->|"FestBrief metrics"| ES
    RS & VB & SP -->|"FestPlanState"| PE
```

## 5. Data Model

Core entities defined in `src/features/pipeline/types.ts` and `src/lib/fest-math.ts`, showing how a `FestBrief` connects to `RunSheetSlot`, `PermissionApproval`, `VolunteerAssignment`, `SponsorDeal`, and `RegistrationEstimateResult`.

```mermaid
erDiagram
    FestBrief {
        string festName
        string category
        string collegeName
        string date
        number expectedFootfall
        number budgetInr
        number campusReach
        number ticketPriceInr
    }
    RunSheetSlot {
        string id
        string start
        string end
        string title
        string track
        string venue
        string ownerTeam
        string status
    }
    VolunteerAssignment {
        string id
        string memberName
        string role
        string team
        string venue
        string shiftStart
        string shiftEnd
        string linkedSlotTitle
        string status
    }
    SponsorDeal {
        string id
        string name
        string tier
        number amountInr
        string deliverables
        string status
        string pointOfContact
    }
    PermissionApproval {
        string id
        string authority
        string requirement
        string deadline
        string status
    }
    RegistrationEstimateResult {
        number estimatedRegistrations
        number estimatedTeams
        number expectedCheckIns
        number recommendedVolunteers
    }

    FestBrief ||--o{ RunSheetSlot : schedules
    FestBrief ||--o{ PermissionApproval : requires
    FestBrief ||--o{ SponsorDeal : funded_by
    FestBrief ||--|| RegistrationEstimateResult : projects
    RunSheetSlot ||--o{ VolunteerAssignment : staffed_by
```

## 6. Sponsor Status State Machine

`SponsorTrackerView.tsx` cycles each `SponsorDeal` through the three `SponsorStatus` values defined in `src/features/pipeline/types.ts` and `PlannerOutputSchema`.

```mermaid
stateDiagram-v2
    [*] --> pledged
    pledged --> confirmed: "Click status pill"
    confirmed --> paid: "Click status pill"
    paid --> pledged: "Cycle reset"
```
