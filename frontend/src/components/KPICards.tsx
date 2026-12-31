import React from 'react';
import { CIStatus, ScanSummary } from '../types';
import { Activity } from 'lucide-react';

interface KPICardsProps {
  summary: ScanSummary;
  ciStatus: CIStatus;
  engineMode?: string;
  noRelevantChanges?: boolean;
}

export const KPICards: React.FC<KPICardsProps> = ({ summary, ciStatus, engineMode = 'unknown', noRelevantChanges = false }) => {
  const getSummaryNarrative = () => {
    if (noRelevantChanges) return 'No permission or data-flow changes were detected.';
    switch (ciStatus) {
      case 'fail':
        return `Blocked: ${summary.new_violations_count} new ${summary.new_violations_count === 1 ? 'data path breaks' : 'data paths break'} your security rules. Merge is prevented.`;
      case 'warn':
        return `${summary.needs_review_count} ${summary.needs_review_count === 1 ? 'finding needs' : 'findings need'} review because some data or destinations are not classified.`;
      case 'pass':
      default:
        return 'No new security violations were found. This change can proceed.';
    }
  };

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-[4px] overflow-hidden">
      {/* Top Telemetry Header */}
      <div className="px-5 py-3 border-b border-[#E5E7EB] flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#FAFAFA]">
        <div className="flex items-center gap-2.5">
          <Activity size={15} className="text-[#4B5563] shrink-0" />
          <p className="text-xs font-medium text-[#111827] leading-snug">
            {getSummaryNarrative()}
          </p>
        </div>

        <details className="text-xs text-[#6B7280] self-end md:self-auto shrink-0">
          <summary className="cursor-pointer">Analysis details</summary>
          <p className="mt-1" title={engineMode}>Engine: {engineMode}; {summary.is_truncated ? 'results may be truncated' : 'complete result set'}; {summary.total_candidate_violations} candidate paths evaluated.</p>
        </details>
      </div>

      {/* 4 Metric Columns with 1px hairline dividers */}
      <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#E5E7EB] bg-white">
        {/* 1. New violations */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-sans font-medium text-[#6B7280]">New findings</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className={`text-2xl font-sans font-semibold tabular-nums tracking-tight ${
                summary.new_violations_count > 0 ? 'text-[#B91C1C]' : 'text-[#111827]'
              }`}
            >
              {summary.new_violations_count}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#6B7280] truncate">
            Introduced in this PR
          </div>
        </div>

        {/* 2. Pre-existing */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-sans font-medium text-[#6B7280]">Existing findings</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-sans font-semibold tabular-nums text-[#111827] tracking-tight">
              {summary.pre_existing_count}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#6B7280] truncate">
            Already in main
          </div>
        </div>

        {/* 3. Resolved paths */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-sans font-medium text-[#6B7280]">Resolved findings</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-sans font-semibold tabular-nums text-[#111827] tracking-tight">
              {summary.resolved_count}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#6B7280] truncate">
            Fixed by this change
          </div>
        </div>

        {/* 4. Needs review */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-sans font-medium text-[#6B7280]">Unclassified findings</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-sans font-semibold tabular-nums text-[#111827] tracking-tight">
              {summary.needs_review_count}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#6B7280] truncate">
            Needs classification
          </div>
        </div>
      </div>
    </div>
  );
};
