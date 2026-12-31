import React from 'react';
import { PathFinding } from '../types';
import { ArrowRight, Eye, Wrench, ShieldCheck } from 'lucide-react';

interface FindingsTableProps {
  findings: PathFinding[];
  selectedFindingId?: string;
  onSelectFinding: (finding: PathFinding) => void;
  onSimulateFix: (finding: PathFinding) => void;
}

const sentenceCase = (val: string) => {
  const spaced = val.replace(/_/g, ' ').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

export const FindingsTable: React.FC<FindingsTableProps> = ({
  findings,
  selectedFindingId,
  onSelectFinding,
  onSimulateFix,
}) => {
  const getSeverityBadge = (severity: string) => {
    if (severity === 'critical') {
      return (
        <span className="text-[11px] font-sans font-medium px-2 py-0.5 rounded-[4px] bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
          Critical
        </span>
      );
    }

    return (
      <span className="text-[11px] font-sans font-medium px-2 py-0.5 rounded-[4px] bg-white text-[#4B5563] border border-[#E5E7EB]">
        {sentenceCase(severity)}
      </span>
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'new':
        return (
          <span className="text-[11px] font-sans text-[#4B5563] px-1.5 py-0.5 rounded-[4px] bg-[#F9FAFB] border border-[#E5E7EB]">
            New
          </span>
        );
      case 'pre_existing':
        return (
          <span className="text-[11px] font-sans font-medium px-2 py-0.5 rounded-[4px] bg-white text-[#4B5563] border border-[#E5E7EB]">
            Existing
          </span>
        );
      case 'resolved':
        return (
          <span className="text-[11px] font-sans font-medium px-2 py-0.5 rounded-[4px] bg-white text-[#4B5563] border border-[#E5E7EB]">
            Resolved
          </span>
        );
      case 'needs_review':
        return (
          <span className="text-[11px] font-sans font-medium px-2 py-0.5 rounded-[4px] bg-white text-[#4B5563] border border-[#E5E7EB]">
            Review
          </span>
        );
      default:
        return null;
    }
  };

  if (findings.length === 0) {
    return (
      <div className="bg-white p-8 rounded-[4px] border border-[#E5E7EB] text-center">
        <div className="inline-flex p-2.5 bg-[#F9FAFB] border border-[#E5E7EB] text-[#4B5563] rounded-[4px] mb-3">
          <ShieldCheck size={22} />
        </div>
        <h3 className="font-sans text-sm font-semibold text-[#111827]">
          Nothing needs your attention in this analysis
        </h3>
        <p className="text-xs text-[#6B7280] max-w-sm mx-auto mt-1">
          No new security violations were found. This does not mean every possible risk has been eliminated.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[4px] border border-[#E5E7EB] overflow-hidden">
      {/* Table Header */}
      <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between bg-[#FAFAFA]">
        <div>
          <h3 className="font-sans font-semibold text-sm text-[#111827]">
            Security findings
          </h3>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Select a finding to see why it matters and how to address it.
          </p>
        </div>
        <span className="text-xs font-sans tabular-nums px-2.5 py-0.5 bg-white rounded-[4px] text-[#4B5563] border border-[#E5E7EB]">
          {findings.length} {findings.length === 1 ? 'finding' : 'findings'}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#FAFAFA] border-b border-[#E5E7EB] text-[#6B7280] font-sans font-medium text-xs">
            <tr>
              <th className="px-5 py-2.5 border-l-2 border-l-transparent font-medium">Severity</th>
              <th className="px-5 py-2.5 font-medium">Rule</th>
              <th className="px-5 py-2.5 font-medium">Data source</th>
              <th className="px-5 py-2.5 font-medium">Data flow</th>
              <th className="px-5 py-2.5 font-medium">Destination</th>
              <th className="px-5 py-2.5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {findings.map((f) => {
              const isSelected = f.id === selectedFindingId;
              const isCriticalSource = f.source_classification === 'restricted';
              const isCriticalSink = f.destination_trust === 'external' || f.destination_trust === 'untrusted';

              return (
                <tr
                  key={f.id}
                  onClick={() => onSelectFinding(f)}
                  className={`cursor-pointer transition-colors ${
                    isSelected ? 'bg-[#F3F4F6]' : 'hover:bg-[#F9FAFB]'
                  }`}
                >
                  <td
                    className={`px-5 py-3.5 whitespace-nowrap border-l-2 transition-colors ${
                      isSelected ? 'border-l-[#111827]' : 'border-l-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {getSeverityBadge(f.severity)}
                      <span className="sr-only">{getStatusBadge(f.status)}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-[#111827]">{f.source_classification === 'restricted' ? 'Prevent restricted data from leaving' : f.policy_name}</div>
                    <details className="mt-1 text-[11px] text-[#6B7280]"><summary className="cursor-pointer">View technical details</summary><code className="font-mono">{f.policy_id}</code><p>{f.policy_rule}</p></details>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-mono font-medium text-[#111827] text-xs">{f.source_id}</div>
                    <span
                      className={`text-[11px] font-sans font-medium ${
                        isCriticalSource ? 'text-[#B91C1C]' : 'text-[#6B7280]'
                      }`}
                    >
                      {sentenceCase(f.source_classification)}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1.5 font-mono text-xs text-[#4B5563]">
                      <span className="text-[#111827] bg-[#F9FAFB] px-2 py-0.5 rounded-[4px] border border-[#E5E7EB] whitespace-nowrap">
                        {f.read_tool}
                      </span>
                      <ArrowRight size={11} className="text-[#9CA3AF] shrink-0" />
                      <span className="text-[#111827] bg-[#F9FAFB] px-2 py-0.5 rounded-[4px] border border-[#E5E7EB] font-medium whitespace-nowrap">
                        {f.agent_id}
                      </span>
                      <ArrowRight size={11} className="text-[#9CA3AF] shrink-0" />
                      <span className="text-[#111827] bg-[#F9FAFB] px-2 py-0.5 rounded-[4px] border border-[#E5E7EB] whitespace-nowrap">
                        {f.send_tool}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-mono font-medium text-[#111827] text-xs">{f.destination_id}</div>
                    <span
                      className={`text-[11px] font-sans font-medium ${
                        isCriticalSink ? 'text-[#B91C1C]' : 'text-[#6B7280]'
                      }`}
                    >
                      {sentenceCase(f.destination_trust)}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => onSelectFinding(f)}
                        className="px-2.5 py-1 text-xs font-medium text-[#111827] bg-white hover:bg-[#F9FAFB] border border-[#E5E7EB] rounded-[4px] transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Eye size={12} />
                        <span>View details</span>
                      </button>

                      {f.status === 'new' && (
                        <button
                          onClick={() => onSimulateFix(f)}
                          className="px-3 py-1 text-xs font-medium text-white bg-[#111827] hover:bg-[#1F2937] rounded-[4px] transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <Wrench size={12} />
                          <span>Simulate fix</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
