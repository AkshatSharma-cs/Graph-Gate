import React from 'react';
import { Scale } from 'lucide-react';

const sentenceCase = (val: string) => {
  const lower = val.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
};

export const PolicyList: React.FC = () => {
  const policies = [
    {
      id: "POL-001",
      name: "Restricted Egress Prohibition",
      severity: "critical",
      scope: "DataClass: restricted -> Destination: external | untrusted",
      action: "Block (Fail CI)",
      isBlocking: true,
      description: "Restricted classification data (e.g. payroll datasets, cryptographic keys, customer PII) must never have any reachable graph data flow to external or untrusted destination sinks.",
      compliance: "SOC2 CC6.1, GDPR Art. 32, NIST SP 800-53 AC-4"
    },
    {
      id: "POL-002",
      name: "Confidential Egress Guardrail",
      severity: "high",
      scope: "DataClass: confidential -> Destination: external | untrusted",
      action: "Block unless exemption registered",
      isBlocking: false,
      description: "Confidential organizational documents may only flow to approved destinations with registered authorization records.",
      compliance: "ISO 27001 A.8.2, SOC2 CC6.3"
    },
    {
      id: "POL-003",
      name: "Unknown Entity Boundary Audit",
      severity: "medium",
      action: "Warn (Review needed)",
      isBlocking: false,
      scope: "DataClass: unknown | Destination: unknown",
      description: "Agents and tools connected to unclassified resources or unverified destination trust levels cannot be proven safe statically.",
      compliance: "Security Architecture Baseline Requirement"
    },
    {
      id: "POL-004",
      name: "External Egress Notice",
      severity: "info",
      action: "Pass (Audit logged)",
      isBlocking: false,
      scope: "DataClass: public | internal -> Destination: external",
      description: "Internal or public operational data flowing to external destinations is audited for visibility.",
      compliance: "Egress Monitoring Baseline"
    },
    {
      id: "POL-005",
      name: "Compliant Internal Flow",
      severity: "info",
      action: "Pass (Approved)",
      isBlocking: false,
      scope: "Destination: internal | approved_external",
      description: "Data flows strictly confined within internal organizational infrastructure.",
      compliance: "Standard Internal Operation"
    }
  ];

  return (
    <div className="bg-white rounded-[4px] border border-[#E5E7EB] overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3.5 bg-[#FAFAFA] border-b border-[#E5E7EB] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="p-1.5 bg-white text-[#4B5563] rounded-[4px] border border-[#E5E7EB]">
            <Scale size={15} />
          </span>
          <div>
            <h3 className="font-sans text-sm font-semibold text-[#111827]">
              Deterministic policy matrix
            </h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Deterministic compliance rules evaluated against graph reachability paths
            </p>
          </div>
        </div>
        <span className="text-xs font-sans tabular-nums px-2.5 py-0.5 bg-white text-[#4B5563] border border-[#E5E7EB] rounded-[4px]">
          {policies.length} active rules
        </span>
      </div>

      {/* Flattened Rules List separated by 1px borders */}
      <div className="divide-y divide-[#E5E7EB]">
        {policies.map((p) => {
          const isCritical = p.severity === 'critical';
          return (
            <div key={p.id} className="p-5 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`text-[11px] font-sans font-medium px-2 py-0.5 rounded-[4px] border ${
                      isCritical
                        ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                        : 'bg-white text-[#4B5563] border-[#E5E7EB]'
                    }`}
                  >
                    {sentenceCase(p.severity)}
                  </span>
                  <div className="flex items-baseline gap-2">
                    <h4 className="font-sans font-semibold text-sm text-[#111827]">{p.name}</h4>
                    <span className="font-mono text-xs text-[#6B7280]">{p.id}</span>
                  </div>
                </div>

                <span
                  className={`text-xs font-sans font-medium px-2.5 py-0.5 rounded-[4px] border shrink-0 ${
                    p.isBlocking
                      ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                      : 'bg-white text-[#4B5563] border-[#E5E7EB]'
                  }`}
                >
                  {p.action}
                </span>
              </div>

              <p className="text-xs text-[#4B5563] leading-relaxed">
                {p.description}
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between pt-2 text-xs gap-1 text-[#6B7280]">
                <div>
                  <span className="font-sans">Scope: </span>
                  <code className="font-mono text-[11px] text-[#111827] bg-[#F9FAFB] px-1.5 py-0.5 rounded-[4px] border border-[#E5E7EB]">
                    {p.scope}
                  </code>
                </div>
                <div className="font-sans text-[#6B7280]">{p.compliance}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
