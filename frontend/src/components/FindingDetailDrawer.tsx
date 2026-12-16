import React from 'react';
import { PathFinding } from '../types';
import { X, ShieldAlert, ArrowRight, Wrench } from 'lucide-react';

interface FindingDetailDrawerProps {
  finding: PathFinding | null;
  onClose: () => void;
  onSimulateFix: (finding: PathFinding) => void;
}

export const FindingDetailDrawer: React.FC<FindingDetailDrawerProps> = ({
  finding,
  onClose,
  onSimulateFix,
}) => {
  if (!finding) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[480px] bg-white shadow-2xl border-l border-[#DFE5E1] z-50 flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="p-5 border-b border-[#DFE5E1] bg-[#FBFBFA] flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span
              className={`text-[11px] font-mono font-semibold uppercase px-2 py-0.5 rounded ${
                finding.severity === 'critical'
                  ? 'bg-red-50 text-[#B42318] border border-red-200'
                  : 'bg-amber-50 text-[#A15C07] border border-amber-200'
              }`}
            >
              {finding.severity.toUpperCase()}
            </span>
            <span className="text-xs font-mono text-[#64716C]">{finding.policy_id}</span>
          </div>
          <h2 className="text-base font-semibold text-[#17211F]">{finding.source_classification === 'restricted' ? 'Restricted data reaches an external service' : finding.policy_name}</h2>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded text-[#64716C] hover:text-[#17211F] hover:bg-[#F5F6F4] transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      {/* Body Content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
        <div className="flex gap-2 text-[#64716C] leading-relaxed">
          <ShieldAlert size={15} className="shrink-0 mt-0.5 text-[#B42318]" />
          <p>{finding.witness_description}</p>
        </div>
        <section>
          <h3 className="font-semibold text-[#17211F] mb-2">Path</h3>
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-[#17211F]">
            {finding.path_node_ids.map((node, index) => <React.Fragment key={`${node}-${index}`}>
              {index > 0 && <ArrowRight size={12} className="text-[#9BA7A1]" />}
              <li className="px-2 py-1 bg-[#F5F6F4] rounded">{node}</li>
            </React.Fragment>)}
          </ol>
        </section>
        <div className="p-3 bg-[#F5F6F4] rounded text-xs text-[#47534F]">
          <span className="font-semibold">Why it matters: </span>{finding.policy_rule}
        </div>
        <details className="border-t border-[#DFE5E1] pt-3">
          <summary className="cursor-pointer text-sm font-medium text-[#286A61]">More details</summary>
          <div className="pt-3 space-y-4">
        <section>
          <h3 className="font-semibold text-[#17211F] mb-2">Evidence steps</h3>
          <div className="space-y-2">
            {finding.witness_steps.map((step) => (
              <div
                key={step.step_number}
                className="p-3 bg-[#FBFBFA] border border-[#DFE5E1] rounded hover:border-[#9BA7A1] transition-all"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-mono font-semibold text-[#286A61]">
                    STEP {step.step_number.toString().padStart(2, '0')}
                  </span>
                  <span className="font-mono text-[11px] text-[#64716C]">
                    [:{step.relationship}]
                  </span>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-xs mb-1">
                  <span className="font-semibold text-[#17211F]">{step.from_node}</span>
                  <ArrowRight size={11} className="text-[#9BA7A1]" />
                  <span className="font-semibold text-[#17211F]">{step.to_node}</span>
                </div>
                <p className="text-[#64716C] text-xs leading-relaxed">{step.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Remediation Targets */}
        <div>
          <div className="font-semibold text-[#17211F] mb-1.5">Suggested changes</div>
          <div className="space-y-2">
            {finding.remediation_targets.map((rem, idx) => (
              <div key={idx} className="p-3 bg-teal-50/40 border border-teal-200 rounded">
                <div className="font-mono text-xs font-semibold text-[#286A61] uppercase mb-1">
                  {rem.action.replace(/_/g, ' ')}
                </div>
                <p className="text-[#17211F] text-xs leading-relaxed">{rem.description}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-[#64716C]">{finding.confidence_note}</p>
          </div>
        </details>
      </div>

      {/* Footer CTA */}
      <div className="p-4 border-t border-[#DFE5E1] bg-[#FBFBFA] flex items-center justify-between">
        <button
          onClick={onClose}
          className="px-3.5 py-1.5 text-xs font-medium text-[#64716C] hover:text-[#17211F] transition-colors cursor-pointer"
        >
          Close
        </button>

        {finding.status === 'new' && (
          <button
            onClick={() => onSimulateFix(finding)}
            className="px-4 py-2 text-xs font-medium text-white bg-[#286A61] hover:bg-[#1f544c] rounded flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Wrench size={13} />
          <span>Try fix</span>
          </button>
        )}
      </div>
    </div>
  );
};
