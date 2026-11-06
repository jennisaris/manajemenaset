'use client';

import { getIssueStageInfo, ISSUE_STAGE_OPTIONS } from '@/lib/issue-stages';

export function getIssueProgressPercentage(status: string): number {
  return getIssueStageInfo(status).cumulativePct;
}

export function getIssueProgressLabel(status: string): string {
  return getIssueStageInfo(status).displayLabel;
}

export function IssueProgressBar({ status }: { status: string }) {
  const stage = getIssueStageInfo(status);
  const percentage = stage.cumulativePct;

  return (
    <div className="w-full space-y-1.5 my-3.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5">
      <div className="flex items-center justify-between text-xs">
        <span
          className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-black ${stage.badgeTone}`}
        >
          {stage.shortLabel} ({percentage}%)
        </span>
        <span className="font-extrabold text-slate-900 text-xs">{percentage}% Selesai</span>
      </div>

      {/* Progress Bar Track */}
      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80 p-0.5 shadow-inner">
        <div
          className={`h-full ${stage.barColor} rounded-full transition-all duration-500 ease-out shadow-sm`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* 6-Stage Step Indicators */}
      <div className="grid grid-cols-3 sm:grid-cols-6 text-[9px] font-bold text-slate-400 text-center pt-1 gap-1">
        {ISSUE_STAGE_OPTIONS.map((stg) => {
          const isPassed = percentage >= stg.cumulativePct;
          return (
            <div
              key={stg.key}
              className={`flex flex-col items-center ${
                isPassed ? 'text-slate-800 font-extrabold' : 'text-slate-400'
              }`}
            >
              <div
                className={`h-2 w-2 rounded-full mb-1 transition-all ${
                  isPassed ? `${stg.barColor} ring-2 ring-slate-200` : 'bg-slate-300'
                }`}
              />
              <span className="truncate max-w-full" title={`${stg.shortLabel} (${stg.cumulativePct}%)`}>
                {stg.shortLabel} ({stg.cumulativePct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const stage = getIssueStageInfo(status);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${stage.badgeTone}`}
    >
      {stage.shortLabel} ({stage.cumulativePct}%)
    </span>
  );
}

