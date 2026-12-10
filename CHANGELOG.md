# Changelog — FestFlow

## [2.0.0] — FestFlow College Fest & Tech Event Redesign

### Changed & Added
- **2-Stage Campus Pipeline:** Replaced the legacy 3-agent trio with **Stage 1: Fest Planner** and **Stage 2: Volunteer Coordinator** tailored to college fests, campus permissions, auditoriums/labs, sponsors, and student shifts (`src/features/pipeline/`).
- **Dashboard Architecture:** Replaced the 3-screen wizard with a persistent left sidebar dashboard (`src/features/dashboard/`).
- **New Campus Operations Modules:**
  - **Volunteer & Team Assignment Board** (`src/features/volunteers/VolunteerBoardView.tsx`)
  - **Sponsor Tracker** (`src/features/sponsors/SponsorTrackerView.tsx`)
  - **Day-of Run Sheet with Live Timeline + ICS/PDF exports** (`src/features/run-sheet/`)
  - **Registration Count Estimator** (`src/features/estimator/RegistrationEstimatorView.tsx`)
- **Design System:** Cool Slate + Electric Indigo + Teal theme (`Space Grotesk` + `DM Sans` + `JetBrains Mono`) with Light/Dark/System support and light-locked PDF/print exports.

### Removed
- Removed legacy `ComparePlansModal`, `MistakesSidebar`, `StartScreen` / `WorkingScreen` / `ResultScreen`, and 3-agent (`Mastermind`, `Workhorse`, `Devil's Advocate`) prompts.
