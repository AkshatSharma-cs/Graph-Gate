import React from 'react';
import { CIStatus, ScanSummary } from '../types';
import { Cpu, Activity } from 'lucide-react';

interface KPICardsProps {
  summary: ScanSummary;
  ciStatus: CIStatus;
}

export const KPICards: React.FC<KPICardsProps> = ({ summary, ciStatus }) => {
  const getSummaryNarrative = () => {
    switch (ciStatus) {
      case 'fail':
        return `${summary.new_violations_count} newly reachable data flow path violates declared security policies. Merge is prevented.`;
      case 'warn':
        return `${summary.needs_review_count} boundary finding(s) require review due to unclassified resources or unverified destination trust levels.`;
      case 'pass':
      default:
        return 'Zero newly reachable sensitive flows introduced. Candidate capability changes strictly conform to all active policies.';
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

        <div className="flex items-center gap-4 text-xs font-sans text-[#6B7280] self-end md:self-auto shrink-0">
          <div className="flex items-center gap-1.5">
            <Cpu size={13} className="text-[#6B7280]" />
            <span>Engine:</span>
            <span className="text-[#111827] font-medium">
              {summary.is_truncated ? 'Truncated (limit)' : 'Exhaustive (FalkorDB)'}
            </span>
          </div>
          <div>
            <span>Evaluated: </span>
            <span className="text-[#111827] font-medium tabular-nums">
              {summary.total_candidate_violations} path(s)
            </span>
          </div>
        </div>
      </div>

      {/* 4 Metric Columns with 1px hairline dividers */}
      <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#E5E7EB] bg-white">
        {/* 1. New violations */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-sans font-medium text-[#6B7280]">New violations</span>
            {summary.new_violations_count > 0 && (
              <span className="text-[11px] font-sans font-medium px-2 py-0.5 rounded-[4px] bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
                Blocking
              </span>
            )}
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
            {summary.new_violations_count > 0 ? 'Introduced in candidate PR' : 'No new risky paths'}
          </div>
        </div>

        {/* 2. Pre-existing */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-sans font-medium text-[#6B7280]">Pre-existing</span>
            <span className="text-[11px] font-sans font-medium px-2 py-0.5 rounded-[4px] bg-white text-[#4B5563] border border-[#E5E7EB]">
              Unchanged
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-sans font-semibold tabular-nums text-[#111827] tracking-tight">
              {summary.pre_existing_count}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#6B7280] truncate">
            Prior baseline debt in main
          </div>
        </div>

        {/* 3. Resolved paths */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-sans font-medium text-[#6B7280]">Resolved paths</span>
            {summary.resolved_count > 0 && (
              <span className="text-[11px] font-sans font-medium px-2 py-0.5 rounded-[4px] bg-white text-[#4B5563] border border-[#E5E7EB]">
                Severed
              </span>
            )}
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-sans font-semibold tabular-nums text-[#111827] tracking-tight">
              {summary.resolved_count}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#6B7280] truncate">
            Risks severed by change
          </div>
        </div>

        {/* 4. Needs review */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-sans font-medium text-[#6B7280]">Needs review</span>
            {summary.needs_review_count > 0 && (
              <span className="text-[11px] font-sans font-medium px-2 py-0.5 rounded-[4px] bg-white text-[#4B5563] border border-[#E5E7EB]">
                Audit
              </span>
            )}
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-sans font-semibold tabular-nums text-[#111827] tracking-tight">
              {summary.needs_review_count}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#6B7280] truncate">
            Boundary classification needed
          </div>
        </div>
      </div>
    </div>
  );
};
