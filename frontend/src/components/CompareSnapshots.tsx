import React from 'react';
import { ConfigurationSnapshot } from '../types';
import { ArrowRight, Plus, GitCompare, GitBranch } from 'lucide-react';

interface CompareSnapshotsProps {
  baseline: ConfigurationSnapshot;
  candidate: ConfigurationSnapshot;
}

const sentenceCase = (val: string) => {
  const spaced = val.replace(/_/g, ' ').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

export const CompareSnapshots: React.FC<CompareSnapshotsProps> = ({ baseline, candidate }) => {
  const baseTools = new Set(baseline.tools.map(t => t.id));
  const candTools = candidate.tools.map(t => t.id);
  const addedTools = candTools.filter(t => !baseTools.has(t));

  const baseReadResources = new Set(baseline.identities.flatMap(i => i.can_read));
  const candReadResources = candidate.identities.flatMap(i => i.can_read);
  const addedReadResources = candReadResources.filter(r => !baseReadResources.has(r));

  const baseSendDestinations = new Set(baseline.identities.flatMap(i => i.can_send_to));
  const candSendDestinations = candidate.identities.flatMap(i => i.can_send_to);
  const addedSendDestinations = candSendDestinations.filter(d => !baseSendDestinations.has(d));

  return (
    <div className="space-y-4">
      {/* Overview Ribbon */}
      <div className="bg-white p-4 rounded-[4px] border border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="p-1.5 bg-[#F9FAFB] text-[#4B5563] rounded-[4px] border border-[#E5E7EB]">
            <GitCompare size={16} />
          </span>
          <div>
            <h3 className="font-sans text-sm font-semibold text-[#111827]">
              Configuration comparison
            </h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Comparing toolchain registrations, identity permissions, and egress sinks
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 font-sans text-xs">
          <div className="px-3 py-1 bg-[#FAFAFA] rounded-[4px] border border-[#E5E7EB]">
            <span className="text-[#6B7280]">Tools: </span>
            <span className="text-[#111827] font-semibold tabular-nums">{baseline.tools.length}</span>
            <ArrowRight size={11} className="inline mx-1 text-[#9CA3AF]" />
            <span className="text-[#111827] font-semibold tabular-nums">{candidate.tools.length}</span>
          </div>

          <div className="px-3 py-1 bg-[#FAFAFA] rounded-[4px] border border-[#E5E7EB]">
            <span className="text-[#6B7280]">Scopes: </span>
            <span className="text-[#111827] font-semibold tabular-nums">{baseReadResources.size}</span>
            <ArrowRight size={11} className="inline mx-1 text-[#9CA3AF]" />
            <span className="text-[#111827] font-semibold tabular-nums">{candReadResources.length}</span>
          </div>
        </div>
      </div>

      {/* Side-by-Side Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Baseline (main) */}
        <div className="bg-white rounded-[4px] border border-[#E5E7EB] overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-[#FAFAFA] border-b border-[#E5E7EB] flex items-center justify-between font-sans">
            <div className="flex items-center gap-2">
              <GitBranch size={13} className="text-[#6B7280]" />
              <span className="text-xs font-semibold text-[#111827]">Baseline (main)</span>
            </div>
            <span className="text-xs text-[#6B7280] tabular-nums">{baseline.agents.length} agent(s)</span>
          </div>

          <div className="text-xs flex-1 divide-y divide-[#E5E7EB]">
            {/* Tools */}
            <div>
              <div className="px-4 py-2 bg-[#F9FAFB] border-b border-[#E5E7EB] text-[#6B7280] text-xs font-sans font-medium">
                Configured tools
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {baseline.tools.map(t => (
                  <div key={t.id} className="px-4 py-2.5 flex items-center justify-between bg-white">
                    <span className="font-mono text-[#111827] font-medium">{t.id}</span>
                    <span className="text-[11px] font-sans px-2 py-0.5 rounded-[4px] bg-white text-[#4B5563] border border-[#E5E7EB]">
                      {sentenceCase(t.kind)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Read Scopes */}
            <div>
              <div className="px-4 py-2 bg-[#F9FAFB] border-b border-[#E5E7EB] text-[#6B7280] text-xs font-sans font-medium">
                Permitted read scopes
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {baseline.identities.flatMap(i => i.can_read.map(r => (
                  <div key={`${i.id}-${r}`} className="px-4 py-2.5 flex items-center justify-between bg-white">
                    <span className="font-mono text-[#111827]">{r}</span>
                    <span className="text-[11px] text-[#6B7280]">
                      via <span className="font-mono">{i.id}</span>
                    </span>
                  </div>
                )))}
              </div>
            </div>

            {/* Egress Sinks */}
            <div>
              <div className="px-4 py-2 bg-[#F9FAFB] border-b border-[#E5E7EB] text-[#6B7280] text-xs font-sans font-medium">
                Egress sinks
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {baseline.destinations.map(d => {
                  const isRiskyTrust = d.trust === 'external' || d.trust === 'untrusted';
                  return (
                    <div key={d.id} className="px-4 py-2.5 flex items-center justify-between bg-white">
                      <span className="font-mono text-[#111827]">{d.id}</span>
                      <span
                        className={`text-[11px] font-sans font-medium px-2 py-0.5 rounded-[4px] border ${
                          isRiskyTrust
                            ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                            : 'bg-white text-[#4B5563] border-[#E5E7EB]'
                        }`}
                      >
                        {sentenceCase(d.trust)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Candidate (PR) */}
        <div className="bg-white rounded-[4px] border border-[#E5E7EB] overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-[#FAFAFA] border-b border-[#E5E7EB] flex items-center justify-between font-sans">
            <span className="text-xs font-semibold text-[#111827]">Candidate (PR #42)</span>
            <span className="text-xs text-[#6B7280] font-medium">Compared against baseline</span>
          </div>

          <div className="text-xs flex-1 divide-y divide-[#E5E7EB]">
            {/* Tools with delta */}
            <div>
              <div className="px-4 py-2 bg-[#F9FAFB] border-b border-[#E5E7EB] text-[#6B7280] text-xs font-sans font-medium">
                Configured tools
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {candidate.tools.map(t => {
                  const isAdded = addedTools.includes(t.id);
                  return (
                    <div key={t.id} className="px-4 py-2.5 flex items-center justify-between bg-white">
                      <div className="flex items-center gap-2">
                        {isAdded && <Plus size={12} className="text-[#4B5563]" />}
                        <span className="font-mono font-medium text-[#111827]">{t.id}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {isAdded && (
                          <span className="text-[11px] font-sans font-medium text-[#111827] px-2 py-0.5 rounded-[4px] bg-[#F3F4F6] border border-[#E5E7EB]">
                            Added
                          </span>
                        )}
                        <span className="text-[11px] font-sans px-2 py-0.5 rounded-[4px] bg-white text-[#4B5563] border border-[#E5E7EB]">
                          {sentenceCase(t.kind)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Read Scopes with delta */}
            <div>
              <div className="px-4 py-2 bg-[#F9FAFB] border-b border-[#E5E7EB] text-[#6B7280] text-xs font-sans font-medium">
                Permitted read scopes
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {candidate.identities.flatMap(i => i.can_read.map(r => {
                  const isAdded = addedReadResources.includes(r);
                  return (
                    <div key={`${i.id}-${r}`} className="px-4 py-2.5 flex items-center justify-between bg-white">
                      <div className="flex items-center gap-2">
                        {isAdded && <Plus size={12} className="text-[#4B5563]" />}
                        <span className="font-mono font-medium text-[#111827]">{r}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {isAdded && (
                          <span className="text-[11px] font-sans font-medium px-2 py-0.5 rounded-[4px] bg-[#F3F4F6] text-[#111827] border border-[#E5E7EB]">
                            Widened scope
                          </span>
                        )}
                        <span className="text-[11px] text-[#6B7280]">
                          via <span className="font-mono">{i.id}</span>
                        </span>
                      </div>
                    </div>
                  );
                }))}
              </div>
            </div>

            {/* Egress Sinks with delta */}
            <div>
              <div className="px-4 py-2 bg-[#F9FAFB] border-b border-[#E5E7EB] text-[#6B7280] text-xs font-sans font-medium">
                Egress sinks
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {candidate.destinations.map(d => {
                  const isAdded = addedSendDestinations.includes(d.id);
                  const isRiskyTrust = d.trust === 'external' || d.trust === 'untrusted';
                  return (
                    <div key={d.id} className="px-4 py-2.5 flex items-center justify-between bg-white">
                      <div className="flex items-center gap-2">
                        {isAdded && (
                          <Plus size={12} className={isRiskyTrust ? 'text-[#B91C1C]' : 'text-[#4B5563]'} />
                        )}
                        <span className="font-mono font-medium text-[#111827]">{d.id}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {isAdded && (
                          <span
                            className={`text-[11px] font-sans font-medium px-2 py-0.5 rounded-[4px] border ${
                              isRiskyTrust
                                ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                                : 'bg-[#F3F4F6] text-[#111827] border-[#E5E7EB]'
                            }`}
                          >
                            New sink
                          </span>
                        )}
                        <span
                          className={`text-[11px] font-sans font-medium px-2 py-0.5 rounded-[4px] border ${
                            isRiskyTrust
                              ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                              : 'bg-white text-[#4B5563] border-[#E5E7EB]'
                          }`}
                        >
                          {sentenceCase(d.trust)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
