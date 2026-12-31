import React from 'react';
import { Scale } from 'lucide-react';

const rules = [
  { id: 'POL-001', name: 'Prevent restricted data from leaving', severity: 'Critical', action: 'Block the change', description: 'Checks whether restricted data can reach an external or untrusted destination. This helps prevent sensitive information from leaving approved systems.', scope: 'Restricted data → external or untrusted destination', compliance: 'SOC 2 CC6.1 · GDPR Art. 32 · NIST SP 800-53 AC-4' },
  { id: 'POL-002', name: 'Protect confidential data', severity: 'High', action: 'Block without an approved exception', description: 'Checks whether confidential documents can reach an external destination without registered approval.', scope: 'Confidential data → external or untrusted destination', compliance: 'ISO 27001 A.8.2 · SOC 2 CC6.3' },
  { id: 'POL-003', name: 'Review unclassified data and destinations', severity: 'Medium', action: 'Request review', description: 'Flags resources without a classification or destinations whose trust level has not been verified. The analysis cannot confirm these paths are safe.', scope: 'Unknown data class or destination trust', compliance: 'Security architecture baseline' },
  { id: 'POL-004', name: 'Record external data flows', severity: 'Info', action: 'Allow and record', description: 'Records public or internal data flows to external destinations so they remain visible.', scope: 'Public or internal data → external destination', compliance: 'Egress monitoring baseline' },
  { id: 'POL-005', name: 'Allow approved internal flows', severity: 'Info', action: 'Allow', description: 'Allows data flows that remain within internal systems or use an approved external destination.', scope: 'Internal or approved destination', compliance: 'Standard internal operation' },
];

export const PolicyList: React.FC = () => (
  <section className="bg-white border border-[#E5E7EB] overflow-hidden" aria-labelledby="rules-heading">
    <header className="px-5 py-4 border-b border-[#E5E7EB] bg-[#F9FAFB]">
      <div className="flex items-center gap-2"><Scale size={16} /><h1 id="rules-heading" className="text-sm font-semibold">Rules</h1></div>
      <p className="mt-1 text-xs text-[#6B7280]">Rules describe which data flows are allowed and what happens when one is broken.</p>
    </header>
    <div className="divide-y divide-[#E5E7EB]">
      {rules.map((rule) => (
        <article key={rule.id} className="px-5 py-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="text-sm font-semibold">{rule.name}</h2>
            <span className="text-xs text-[#6B7280]">{rule.severity} · {rule.action}</span>
          </div>
          <p className="mt-1 text-xs text-[#4B5563] leading-relaxed">{rule.description}</p>
          <details className="mt-2 text-xs text-[#6B7280]">
            <summary className="cursor-pointer">View technical details</summary>
            <p className="mt-2"><span className="font-medium text-[#374151]">Rule ID:</span> <code className="font-mono">{rule.id}</code></p>
            <p><span className="font-medium text-[#374151]">Scope:</span> <code className="font-mono">{rule.scope}</code></p>
          </details>
          <details className="mt-2 text-xs text-[#6B7280]">
            <summary className="cursor-pointer">Compliance references</summary>
            <p className="mt-2">References only; they do not imply certification or compliance.</p>
            <p>{rule.compliance}</p>
          </details>
        </article>
      ))}
    </div>
  </section>
);
