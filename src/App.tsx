import { ThemeToggle } from './components/ThemeToggle';

/** Root Shubh Utsav application shell. */
export function App(): React.JSX.Element {
  return (
    <div className="min-h-screen bg-[#f5f5f7] text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      <header className="flex items-center justify-between px-6 py-4">
        <span className="text-lg font-semibold tracking-tight">Shubh Utsav</span>
        <ThemeToggle />
      </header>
      <main className="mx-auto max-w-5xl px-6 py-12">
        <h1 className="text-3xl font-bold tracking-tight">
          Shubh Utsav — AI Planner for Indian Family Events
        </h1>
      </main>
    </div>
  );
}

export default App;
