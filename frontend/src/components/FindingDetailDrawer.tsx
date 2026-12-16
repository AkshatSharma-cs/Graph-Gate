import React from 'react';
import { PathFinding } from '../types';
import { X, ShieldAlert, ArrowRight, Wrench } from 'lucide-react';

interface FindingDetailDrawerProps {
  finding: PathFinding | null;
  onClose: () => void;
  onSimulateFix: (finding: PathFinding) => void;
}

const sentenceCase = (val: string) => {
  const spaced = val.replace(/_/g, ' ').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

export const FindingDetailDrawer: React.FC<FindingDetailDrawerProps> = ({
  finding,
  onClose,
  onSimulateFix,
}) => {
  if (!finding) return null;

  const isCritical = finding.severity === 'critical';

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[480px] bg-white shadow-panel border-l border-[#E5E7EB] z-50 flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="p-5 border-b border-[#E5E7EB] bg-[#FAFAFA] flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span
              className={`text-[11px] font-sans font-medium px-2 py-0.5 rounded-[4px] border ${
                isCritical
                  ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                  : 'bg-white text-[#4B5563] border-[#E5E7EB]'
              }`}
            >
              {sentenceCase(finding.severity)}
            </span>
            <span className="text-xs font-mono text-[#6B7280]">{finding.policy_id}</span>
          </div>
          <h2 className="text-base font-semibold text-[#111827]">
            {finding.source_classification === 'restricted'
              ? 'Restricted data reaches an external service'
              : finding.policy_name}
          </h2>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-[4px] text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      {/* Body Content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
        <div className="flex gap-2 text-[#4B5563] leading-relaxed">
          <ShieldAlert
            size={15}
            className={`shrink-0 mt-0.5 ${isCritical ? 'text-[#B91C1C]' : 'text-[#6B7280]'}`}
          />
          <p>{finding.witness_description}</p>
        </div>

        <section>
          <h3 className="font-sans font-semibold text-[#111827] mb-2">Path</h3>
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-[#111827]">
            {finding.path_node_ids.map((node, index) => (
              <React.Fragment key={`${node}-${index}`}>
                {index > 0 && <ArrowRight size={12} className="text-[#9CA3AF]" />}
                <li className="px-2 py-1 bg-[#F9FAFB] border border-[#E5E7EB] rounded-[4px] font-mono text-[11px]">
                  {node}
                </li>
              </React.Fragment>
            ))}
          </ol>
        </section>

        <div className="p-3 bg-[#FAFAFA] border border-[#E5E7EB] rounded-[4px] text-xs text-[#4B5563]">
          <span className="font-semibold text-[#111827]">Why it matters: </span>
          {finding.policy_rule}
        </div>

        <details className="border-t border-[#E5E7EB] pt-4">
          <summary className="cursor-pointer text-xs font-medium text-[#111827] hover:text-[#4B5563]">
            Evidence steps & suggested changes
          </summary>
          <div className="pt-3 space-y-4">
            <section>
              <h3 className="font-sans font-semibold text-[#111827] mb-2">Evidence steps</h3>
              <div className="border border-[#E5E7EB] rounded-[4px] divide-y divide-[#E5E7EB] bg-white">
                {finding.witness_steps.map((step) => (
                  <div key={step.step_number} className="p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-sans font-medium text-[#4B5563]">
                        Step {step.step_number}
                      </span>
                      <span className="font-mono text-[11px] text-[#6B7280]">
                        {step.relationship}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-xs mb-1">
                      <span className="font-medium text-[#111827]">{step.from_node}</span>
                      <ArrowRight size={11} className="text-[#9CA3AF]" />
                      <span className="font-medium text-[#111827]">{step.to_node}</span>
                    </div>
                    <p className="text-[#6B7280] text-xs leading-relaxed">{step.detail}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Remediation Targets */}
            <div>
              <div className="font-sans font-semibold text-[#111827] mb-2">Suggested changes</div>
              <div className="border border-[#E5E7EB] rounded-[4px] divide-y divide-[#E5E7EB] bg-white">
                {finding.remediation_targets.map((rem, idx) => (
                  <div key={idx} className="p-3">
                    <div className="font-sans text-xs font-semibold text-[#111827] mb-1">
                      {sentenceCase(rem.action)}
                    </div>
                    <p className="text-[#4B5563] text-xs leading-relaxed">{rem.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-xs text-[#6B7280]">{finding.confidence_note}</p>
          </div>
        </details>
      </div>

      {/* Footer CTA */}
      <div className="p-4 border-t border-[#E5E7EB] bg-[#FAFAFA] flex items-center justify-between">
        <button
          onClick={onClose}
          className="px-3.5 py-1.5 text-xs font-medium text-[#4B5563] hover:text-[#111827] transition-colors cursor-pointer"
        >
          Close
        </button>

        {finding.status === 'new' && (
          <button
            onClick={() => onSimulateFix(finding)}
            className="px-4 py-2 text-xs font-medium text-white bg-[#111827] hover:bg-[#1F2937] rounded-[4px] flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Wrench size={13} />
            <span>Try fix</span>
          </button>
        )}
      </div>
    </div>
  );
};
