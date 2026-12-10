import { useState } from 'react';
import { CalendarPlus, Download, FileJson, FileText } from 'lucide-react';
import {
  COORDINATOR_AGENT_NAME,
  COORDINATOR_SYSTEM_PROMPT,
  PLANNER_AGENT_NAME,
  PLANNER_SYSTEM_PROMPT,
} from '../pipeline/prompts';
import type { FestPlanState } from '../pipeline/types';
import { downloadFestIcs } from '../run-sheet/exportRunSheet';

interface PromptsExportViewProps {
  planState: FestPlanState;
}

/** Inspect 2-stage FestFlow system prompts and export PDF, ICS, or JSON dossiers. */
export function PromptsExportView({
  planState,
}: PromptsExportViewProps): React.JSX.Element {
  const [pdfBusy, setPdfBusy] = useState(false);

  const handleExportPdf = async (): Promise<void> => {
    setPdfBusy(true);
    try {
      const { downloadFestPdf } = await import('../run-sheet/exportRunSheet');
      downloadFestPdf(planState);
    } finally {
      setPdfBusy(false);
    }
  };

  const handleExportJson = (): void => {
    const blob = new Blob([JSON.stringify(planState, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = planState.brief.festName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `${slug || 'festflow'}-plan.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Agent Prompts &amp; Exports
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Download light-themed operational dossiers or review the 2-stage system
            prompts powering FestFlow.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pdfBusy}
            onClick={() => void handleExportPdf()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {pdfBusy ? 'Generating PDF...' : 'Export Ops PDF'}
          </button>
          <button
            type="button"
            onClick={() => downloadFestIcs(planState.brief, planState.runSheet)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-100 dark:hover:bg-zinc-800"
          >
            <CalendarPlus
              className="h-4 w-4 text-teal-600 dark:text-teal-400"
              aria-hidden="true"
            />
            Export .ICS
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-100 dark:hover:bg-zinc-800"
          >
            <FileJson
              className="h-4 w-4 text-indigo-600 dark:text-indigo-400"
              aria-hidden="true"
            />
            Export JSON
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[
          { title: PLANNER_AGENT_NAME, body: PLANNER_SYSTEM_PROMPT },
          { title: COORDINATOR_AGENT_NAME, body: COORDINATOR_SYSTEM_PROMPT },
        ].map((card) => (
          <section
            key={card.title}
            className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
              <FileText
                className="h-4 w-4 text-indigo-600 dark:text-indigo-400"
                aria-hidden="true"
              />
              {card.title}
            </h3>
            <pre className="mt-3 max-h-96 overflow-auto rounded-xl bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 dark:bg-zinc-950 dark:text-slate-200">
              {card.body}
            </pre>
          </section>
        ))}
      </div>
    </div>
  );
}
