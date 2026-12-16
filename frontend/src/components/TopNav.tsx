import React from 'react';
import { CIStatus, DemoScenario } from '../types';
import { RefreshCw, GitPullRequest, ChevronDown, ShieldAlert, AlertCircle, Check } from 'lucide-react';

interface TopNavProps {
  scenarios: DemoScenario[];
  activeScenarioId: string;
  onSelectScenario: (scenarioId: string) => void;
  onReRunAnalysis: () => void;
  isLoading: boolean;
  ciStatus: CIStatus;
}

export const TopNav: React.FC<TopNavProps> = ({
  scenarios,
  activeScenarioId,
  onSelectScenario,
  onReRunAnalysis,
  isLoading,
  ciStatus,
}) => {
  const getStatusBadge = () => {
    switch (ciStatus) {
      case 'fail':
        return (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] rounded-[4px] font-sans text-xs font-medium">
            <ShieldAlert size={13} />
            <span>Example result: Blocked</span>
          </div>
        );
      case 'warn':
        return (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#E5E7EB] text-[#374151] rounded-[4px] font-sans text-xs font-medium">
            <AlertCircle size={13} className="text-[#6B7280]" />
            <span>Example result: Review</span>
          </div>
        );
      case 'pass':
      default:
        return (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#E5E7EB] text-[#374151] rounded-[4px] font-sans text-xs font-medium">
            <Check size={13} className="text-[#6B7280]" />
            <span>Example result: Safe</span>
          </div>
        );
    }
  };

  return (
    <header className="app-topnav min-h-[54px] bg-white border-b border-[#E5E7EB] px-3 sm:px-5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0 select-none z-10">
      {/* Left: Scenario Selector */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
          <GitPullRequest size={14} className="text-[#4B5563]" />
          <span>Example:</span>
        </div>

        <div className="relative">
          <select
            value={activeScenarioId}
            onChange={(e) => onSelectScenario(e.target.value)}
            className="text-xs font-medium text-[#111827] bg-white hover:bg-[#F9FAFB] border border-[#E5E7EB] hover:border-[#D1D5DB] rounded-[4px] px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#111827] focus:border-[#111827] cursor-pointer appearance-none pr-8 w-[min(58vw,320px)] sm:w-auto sm:max-w-sm truncate transition-colors"
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id} className="text-[#111827] bg-white">
                {s.title}
              </option>
            ))}
          </select>
          <ChevronDown
            size={13}
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7280]"
          />
        </div>
      </div>

      {/* Right: Authoritative CI Status & Re-Run Trigger */}
      <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3">
        {getStatusBadge()}

        <button
          onClick={onReRunAnalysis}
          disabled={isLoading}
          className="px-3 py-1.5 bg-[#111827] hover:bg-[#1F2937] active:bg-[#030712] text-white rounded-[4px] text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} />
          <span>{isLoading ? 'Checking…' : 'Run check'}</span>
        </button>
      </div>
    </header>
  );
};
