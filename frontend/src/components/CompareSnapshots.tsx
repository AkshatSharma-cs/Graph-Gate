import React, { useMemo, useState } from 'react';
import { AnalysisResult, ConfigurationSnapshot } from '../types';
import { GitCompare, GitBranch } from 'lucide-react';

interface CompareSnapshotsProps { baseline: ConfigurationSnapshot; initialCandidate: ConfigurationSnapshot; candidate: ConfigurationSnapshot; initialAnalysis: AnalysisResult; currentAnalysis: AnalysisResult | null }
type Change = { key: string; category: string; label: string; before?: string; after?: string; kind: 'added' | 'removed' | 'changed' | 'unchanged' };

const collect = (snapshot: ConfigurationSnapshot): Map<string, Omit<Change, 'kind'>> => {
  const records = new Map<string, Omit<Change, 'kind'>>();
  snapshot.tools.forEach(t => records.set(`tool:${t.id}`, { key: `tool:${t.id}`, category: 'Tool', label: t.name || t.id, after: `${t.kind} tool${t.identity_id ? ` using ${t.identity_id}` : ''}${t.context_id ? ` with ${t.context_id} context` : ''}` }));
  snapshot.agents.forEach(agent => records.set(`agent:${agent.id}`, { key: `agent:${agent.id}`, category: 'Agent', label: agent.name || agent.id, after: `${agent.framework}; tools: ${[...agent.tools].sort().join(', ')}${agent.context_id ? `; context: ${agent.context_id}` : ''}` }));
  snapshot.identities.forEach(identity => records.set(`identity:${identity.id}`, { key: `identity:${identity.id}`, category: 'Identity', label: identity.name || identity.id, after: identity.principal_type }));
  snapshot.identities.forEach(identity => {
    identity.can_read.forEach(resource => {
      const key = `read:${identity.id}:${resource}`;
      records.set(key, { key, category: 'Data access', label: `${resource} via ${identity.id}`, after: 'Can read' });
    });
    identity.can_send_to.forEach(destination => {
      const key = `send:${identity.id}:${destination}`;
      records.set(key, { key, category: 'Data flow', label: `${identity.id} → ${destination}`, after: 'Can send data' });
    });
  });
  snapshot.destinations.forEach(destination => {
    const key = `destination:${destination.id}`;
    records.set(key, { key, category: 'Destination', label: destination.name || destination.id, after: `Trust: ${destination.trust}` });
  });
  snapshot.resources.forEach(resource => {
    const key = `resource:${resource.id}`;
    records.set(key, { key, category: 'Data classification', label: resource.name || resource.id, after: `${resource.classification} (${resource.resource_type})` });
  });
  snapshot.contexts.forEach(context => {
    const key = `context:${context.id}`;
    records.set(key, { key, category: 'Agent context', label: context.name || context.id, after: context.is_shared ? 'Shared context' : 'Isolated context' });
  });
  snapshot.policies.forEach(policy => {
    const key = `rule:${policy.id}`;
    records.set(key, { key, category: 'Rule', label: policy.name, after: `${policy.severity}: ${policy.description}` });
  });
  return records;
};

export const getSnapshotChangeCount = (baseline: ConfigurationSnapshot, candidate: ConfigurationSnapshot) => {
  const before = collect(baseline); const after = collect(candidate);
  return [...new Set([...before.keys(), ...after.keys()])].filter(key => before.get(key)?.after !== after.get(key)?.after).length;
};

export const CompareSnapshots: React.FC<CompareSnapshotsProps> = ({ baseline, initialCandidate, candidate, initialAnalysis, currentAnalysis }) => {
  const [showUnchanged, setShowUnchanged] = useState(false);
  const changes = useMemo(() => {
    const before = collect(initialCandidate); const after = collect(candidate);
    const keys = new Set([...before.keys(), ...after.keys()]);
    return [...keys].map(key => {
      const oldValue = before.get(key); const newValue = after.get(key); const value = newValue ?? oldValue!;
      const kind: Change['kind'] = !oldValue ? 'added' : !newValue ? 'removed' : oldValue.after !== newValue.after ? 'changed' : 'unchanged';
      return { ...value, before: oldValue?.after, after: newValue?.after, kind };
    });
  }, [initialCandidate, candidate]);
  const visible = changes.filter(change => showUnchanged || change.kind !== 'unchanged');
  const changedCount = changes.filter(change => change.kind !== 'unchanged').length;
  const active = (finding: AnalysisResult['findings'][number]) => ['new', 'pre_existing', 'needs_review'].includes(finding.status);
  const currentFingerprints = new Set((currentAnalysis?.findings ?? []).filter(active).map(f => f.path_fingerprint));
  const resolved = initialAnalysis.findings.filter(active).filter(f => !currentFingerprints.has(f.path_fingerprint));
  const remaining = (currentAnalysis?.findings ?? []).filter(active);

  return <div className="space-y-4"><section className="bg-white border border-[#E5E7EB] overflow-hidden" aria-labelledby="changes-heading">
    <header className="px-5 py-4 border-b border-[#E5E7EB] bg-[#F9FAFB] flex flex-wrap justify-between items-center gap-3">
      <div className="flex items-start gap-2"><GitCompare size={16} className="mt-0.5"/><div><h1 id="changes-heading" className="text-sm font-semibold">Initial to corrected changes</h1><p className="mt-1 text-xs text-[#6B7280]">Review the suggested configuration delta and the findings from each actual scan.</p></div></div>
      <label className="inline-flex items-center gap-2 text-xs text-[#374151]"><input type="checkbox" checked={showUnchanged} onChange={e => setShowUnchanged(e.target.checked)} />Show unchanged</label>
    </header>
    <div className="px-5 py-3 border-b border-[#E5E7EB] flex items-center justify-between text-xs"><span className="font-medium">{showUnchanged ? 'All compared items' : 'Changes only'}</span><span className="text-[#6B7280]">{changedCount} {changedCount === 1 ? 'change' : 'changes'}</span></div>
    {visible.length ? <ul className="divide-y divide-[#E5E7EB]">{visible.map(change => <li key={change.key} className="px-5 py-3 grid grid-cols-1 sm:grid-cols-[120px_1fr_180px] gap-1 sm:gap-4 text-xs">
      <span className="text-[#6B7280]">{change.category}</span><div className="min-w-0"><p className="font-medium text-[#111827] break-words">{change.label}</p>{change.kind === 'changed' && <p className="mt-1 text-[#6B7280]">{change.before} → {change.after}</p>}</div>
      <span className={`sm:text-right ${change.kind === 'added' ? 'text-[#991B1B]' : change.kind === 'removed' ? 'text-[#166534]' : 'text-[#6B7280]'}`}>{change.kind === 'added' ? `New ${change.category.toLowerCase()}` : change.kind === 'removed' ? `Removed ${change.category.toLowerCase()}` : change.kind === 'changed' ? 'Changed' : 'Unchanged'}</span>
    </li>)}</ul> : <p className="px-5 py-8 text-sm text-[#4B5563]">No permission or data-flow changes were detected.</p>}
    <details className="px-5 py-3 border-t border-[#E5E7EB] text-xs text-[#6B7280]"><summary className="cursor-pointer flex items-center gap-2"><GitBranch size={13}/> Compared versions</summary><div className="mt-2 grid sm:grid-cols-3 gap-4"><p>Baseline: {baseline.agents.length} agents, {baseline.tools.length} tools</p><p>Initial: {initialCandidate.agents.length} agents, {initialCandidate.tools.length} tools</p><p>Corrected: {candidate.agents.length} agents, {candidate.tools.length} tools</p></div></details>
  </section>
  <section className="grid md:grid-cols-2 gap-4">
    <details className="bg-white border border-[#E5E7EB] p-4 text-xs"><summary className="cursor-pointer font-semibold text-[#111827]">Inspect initial configuration</summary><pre className="mt-3 overflow-auto max-h-96 whitespace-pre-wrap break-words text-[#4B5563]">{JSON.stringify(initialCandidate, null, 2)}</pre></details>
    <details className="bg-white border border-[#E5E7EB] p-4 text-xs"><summary className="cursor-pointer font-semibold text-[#111827]">Inspect corrected configuration</summary><pre className="mt-3 overflow-auto max-h-96 whitespace-pre-wrap break-words text-[#4B5563]">{JSON.stringify(candidate, null, 2)}</pre></details>
  </section>
  <section className="bg-white border border-[#E5E7EB] p-4 space-y-3" aria-label="Before and after findings">
    <h2 className="text-sm font-semibold">Analysis comparison</h2>
    <p className="text-xs text-[#6B7280]">Initial scan: {initialAnalysis.findings.filter(active).length} active finding(s). Corrected scan: {currentAnalysis ? `${remaining.length} active finding(s)` : 'not run'}.</p>
    {resolved.length > 0 && <div><h3 className="text-xs font-semibold text-[#166534]">Resolved by corrected scan</h3><ul className="mt-1 list-disc pl-5 text-xs text-[#374151]">{resolved.map(f => <li key={f.path_fingerprint}>{f.policy_name}: {f.source_id} via {f.agent_id} to {f.destination_id}</li>)}</ul></div>}
    {remaining.length > 0 && <div><h3 className="text-xs font-semibold text-[#991B1B]">Remaining findings</h3><ul className="mt-1 list-disc pl-5 text-xs text-[#374151]">{remaining.map(f => <li key={f.path_fingerprint}>{f.policy_name}: {f.source_id} via {f.agent_id} to {f.destination_id} ({f.status})</li>)}</ul></div>}
    {currentAnalysis && resolved.length === 0 && remaining.length === 0 && <p className="text-xs text-[#4B5563]">The corrected scan returned no active findings. No initial finding was marked resolved without a matching re-analysis result.</p>}
    {!currentAnalysis && <p className="text-xs text-[#991B1B]">No corrected configuration analysis is available yet; remediation is unverified.</p>}
  </section></div>;
};
