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
    <div className="w-full space-y-2 my-3.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="relative group inline-flex items-center">
          <span
            tabIndex={0}
            title={`${stage.shortLabel} (${percentage}%): ${stage.fullTitle}`}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-black cursor-help outline-none focus:ring-2 focus:ring-[#165DFF]/30 ${stage.badgeTone}`}
          >
            {stage.stageNumber === 6
              ? `${stage.shortLabel} • Selesai (${percentage}%)`
              : `${stage.shortLabel} (${percentage}%)`}
          </span>

          {/* Floating Tooltip for Active Stage */}
          <div
            role="tooltip"
            className="pointer-events-none invisible absolute left-0 bottom-full z-30 mb-2 w-72 max-w-[80vw] rounded-xl border border-slate-700/80 bg-slate-900/95 px-3 py-2 text-left text-[11px] text-white opacity-0 shadow-xl backdrop-blur-md transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
          >
            <div className="font-extrabold text-sky-300">
              {stage.shortLabel} • Bobot {stage.weight}% (Akumulatif {stage.cumulativePct}%)
            </div>
            <p className="mt-0.5 font-medium leading-relaxed text-slate-100">{stage.fullTitle}</p>
          </div>
        </div>

        <span className="font-extrabold text-slate-900 text-xs">{percentage}% Selesai</span>
      </div>

      {/* Progress Bar Track */}
      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80 p-0.5 shadow-inner">
        <div
          className={`h-full ${stage.barColor} rounded-full transition-all duration-500 ease-out shadow-sm`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* 6-Stage Step Indicators with Hover Tooltip */}
      <div className="grid grid-cols-3 sm:grid-cols-6 text-[10px] font-bold text-slate-400 text-center pt-1 gap-1.5">
        {ISSUE_STAGE_OPTIONS.map((stg, idx) => {
          const isPassed = percentage >= stg.cumulativePct;
          const isCurrent = stage.key === stg.key;
          const tooltipAlignClass =
            idx === 0
              ? 'left-0'
              : idx === ISSUE_STAGE_OPTIONS.length - 1
                ? 'right-0'
                : 'left-1/2 -translate-x-1/2';

          return (
            <div
              key={stg.key}
              tabIndex={0}
              title={`${stg.shortLabel} (${stg.cumulativePct}%): ${stg.fullTitle}`}
              className={`relative group flex flex-col items-center rounded-lg px-1 py-1 cursor-help transition outline-none focus:ring-2 focus:ring-[#165DFF]/30 ${
                isCurrent
                  ? 'bg-white text-slate-900 font-extrabold shadow-2xs ring-1 ring-slate-200/80'
                  : isPassed
                    ? 'text-slate-700 font-bold hover:bg-white/70'
                    : 'text-slate-400 hover:bg-white/60 hover:text-slate-600'
              }`}
            >
              <div
                className={`h-2.5 w-2.5 rounded-full mb-1 transition-all ${
                  isCurrent
                    ? `${stg.barColor} ring-3 ring-slate-200 scale-110`
                    : isPassed
                      ? `${stg.barColor} ring-2 ring-slate-200`
                      : 'bg-slate-300'
                }`}
              />
              <span className="leading-tight whitespace-nowrap">
                {stg.shortLabel} ({stg.cumulativePct}%)
              </span>

              {/* Hover Tooltip */}
              <div
                role="tooltip"
                className={`pointer-events-none invisible absolute bottom-full ${tooltipAlignClass} z-30 mb-2 w-64 max-w-[75vw] rounded-xl border border-slate-700/80 bg-slate-900/95 px-3 py-2 text-left text-[11px] text-white opacity-0 shadow-xl backdrop-blur-md transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100`}
              >
                <div className="flex items-center justify-between gap-2 font-extrabold text-sky-300">
                  <span>{stg.shortLabel}</span>
                  <span className="text-[10px] text-slate-300">
                    Bobot {stg.weight}% • Total {stg.cumulativePct}%
                  </span>
                </div>
                <p className="mt-1 font-medium leading-relaxed text-slate-100">{stg.fullTitle}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function StatusPill({ status, alignRight = false }: { status: string; alignRight?: boolean }) {
  const stage = getIssueStageInfo(status);
  return (
    <span className="relative group inline-flex items-center">
      <span
        tabIndex={0}
        title={`${stage.shortLabel} (${stage.cumulativePct}%): ${stage.fullTitle}`}
        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold cursor-help outline-none focus:ring-2 focus:ring-[#165DFF]/30 whitespace-nowrap ${stage.badgeTone}`}
      >
        {stage.stageNumber === 6
          ? `${stage.shortLabel} • Selesai (${stage.cumulativePct}%)`
          : `${stage.shortLabel} (${stage.cumulativePct}%)`}
      </span>
      <span
        role="tooltip"
        className={`pointer-events-none invisible absolute bottom-full ${alignRight ? 'right-0' : 'left-0'} z-30 mb-2 w-64 max-w-[75vw] rounded-xl border border-slate-700/80 bg-slate-900/95 px-3 py-2 text-left text-[11px] font-normal text-white opacity-0 shadow-xl backdrop-blur-md transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 whitespace-normal`}
      >
        <span className="block font-extrabold text-sky-300">
          {stage.shortLabel} • Bobot {stage.weight}% (Akumulatif {stage.cumulativePct}%)
        </span>
        <span className="mt-0.5 block font-medium leading-relaxed text-slate-100">{stage.fullTitle}</span>
      </span>
    </span>
  );
}
