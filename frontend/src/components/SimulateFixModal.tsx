import React, { useState } from 'react';
import { ConfigurationSnapshot, PathFinding, SimulateFixResult } from '../types';
import { simulateFix } from '../api/client';
import { X, Wrench, CheckCircle2, RefreshCw } from 'lucide-react';

interface SimulateFixModalProps {
  scanId: string;
  candidateSnapshot: ConfigurationSnapshot;
  finding: PathFinding | null;
  isOpen: boolean;
  onClose: () => void;
  onApplyFix: (edge: [string, string, string]) => Promise<void>;
}

const sentenceCase = (val: string) => {
  const spaced = val.replace(/_/g, ' ').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

export const SimulateFixModal: React.FC<SimulateFixModalProps> = ({
  scanId,
  candidateSnapshot,
  finding,
  isOpen,
  onClose,
  onApplyFix,
}) => {
  const [selectedEdgeIdx, setSelectedEdgeIdx] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<SimulateFixResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isApplying, setIsApplying] = useState(false);

  if (!isOpen || !finding) return null;

  const targets = finding.remediation_targets || [];

  const handleSimulate = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const chosenTarget = targets[selectedEdgeIdx];
      const res = await simulateFix(
        scanId,
        candidateSnapshot,
        chosenTarget?.edge
      );
      setResult(res);
    } catch (err: any) {
      setError(err.message || 'Simulation execution failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApply = async () => {
    const edge = targets[selectedEdgeIdx]?.edge;
    if (!edge) return;
    setIsApplying(true);
    setError(null);
    try {
      await onApplyFix(edge);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Could not apply and verify this change');
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 p-4 animate-in fade-in duration-150 select-none">
      <div className="bg-white rounded-[4px] border border-[#E5E7EB] shadow-modal w-full max-w-lg overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-[#FAFAFA] border-b border-[#E5E7EB] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 bg-white text-[#4B5563] rounded-[4px] border border-[#E5E7EB]">
              <Wrench size={15} />
            </span>
            <div>
              <h3 className="font-sans text-sm font-semibold text-[#111827]">
                Counterfactual remediation simulator
              </h3>
              <p className="text-xs text-[#6B7280]">
                Test breaking reachable paths in an isolated temporary graph
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-[4px] text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs">
          <div>
            <div className="font-sans font-medium text-[#4B5563] mb-2 text-xs">
              Select relationship to sever
            </div>
            <div className="border border-[#E5E7EB] rounded-[4px] divide-y divide-[#E5E7EB]">
              {targets.map((tgt, idx) => (
                <label
                  key={idx}
                  className={`flex items-start gap-3 p-3.5 cursor-pointer transition-colors ${
                    selectedEdgeIdx === idx
                      ? 'bg-[#F3F4F6] text-[#111827]'
                      : 'bg-white text-[#111827] hover:bg-[#F9FAFB]'
                  }`}
                >
                  <input
                    type="radio"
                    name="remediation_edge"
                    checked={selectedEdgeIdx === idx}
                    onChange={() => {
                      setSelectedEdgeIdx(idx);
                      setResult(null);
                    }}
                    className="mt-1 accent-[#111827] focus:ring-0"
                  />
                  <div className="flex-1">
                    <div className="font-sans text-xs font-semibold text-[#111827] mb-0.5">
                      {sentenceCase(tgt.action)}
                    </div>
                    <div className="text-xs text-[#4B5563] leading-snug">{tgt.description}</div>
                    <div className="mt-1.5 font-mono text-[11px] text-[#4B5563] bg-white px-2 py-0.5 rounded-[4px] inline-block border border-[#E5E7EB]">
                      ({tgt.edge[0]}) -[:{tgt.edge[1]}]-&gt; ({tgt.edge[2]})
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Trigger Button */}
          {!result && (
            <button
              onClick={handleSimulate}
              disabled={isLoading}
              className="w-full py-2.5 px-4 bg-[#111827] hover:bg-[#1F2937] text-white font-medium text-xs rounded-[4px] flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <RefreshCw size={13} className="animate-spin" />
                  <span>Executing graph simulation...</span>
                </>
              ) : (
                <>
                  <Wrench size={13} />
                  <span>Execute counterfactual simulation</span>
                </>
              )}
            </button>
          )}

          {error && (
            <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] rounded-[4px] text-xs font-sans">
              {error}
            </div>
          )}

          {/* Result Block */}
          {result && (
            <div className="space-y-3 p-4 rounded-[4px] border border-[#E5E7EB] bg-[#FAFAFA] animate-in fade-in duration-200">
              <div className="flex items-center gap-2 text-[#111827] font-sans font-semibold text-xs">
                <CheckCircle2 size={15} className="text-[#4B5563]" />
                <span>Temporary simulation result</span>
              </div>
              <p className="text-[#4B5563] text-xs font-sans leading-relaxed">
                {result.explanation}
              </p>

              <div className="grid grid-cols-2 border border-[#E5E7EB] rounded-[4px] divide-x divide-[#E5E7EB] bg-white font-sans">
                <div className="p-3">
                  <div className="text-xs text-[#6B7280]">Before fix</div>
                  <div className="text-lg font-semibold tabular-nums text-[#B91C1C]">
                    {result.original_violation_count} violation(s)
                  </div>
                </div>
                <div className="p-3">
                  <div className="text-xs text-[#6B7280]">After severance</div>
                  <div className="text-lg font-semibold tabular-nums text-[#111827]">
                    {result.remediated_violation_count} violation(s)
                  </div>
                </div>
              </div>

              <div className="text-xs font-sans text-[#6B7280]">
                This is a suggestion tested on a temporary snapshot. Apply it to create a corrected configuration and rerun the full analysis before treating it as verified.
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#FAFAFA] border-t border-[#E5E7EB] flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium text-[#4B5563] hover:text-[#111827] transition-colors cursor-pointer"
          >
            Close
          </button>

          {result && (
            <button
              onClick={handleApply}
              disabled={isApplying || !targets[selectedEdgeIdx]?.edge}
              className="px-4 py-1.5 text-xs font-medium text-white bg-[#111827] hover:bg-[#1F2937] rounded-[4px] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isApplying ? 'Applying and verifying…' : 'Apply change and verify'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
