import React, { useEffect, useState } from 'react';
import {
  AnalysisResult,
  ConfigurationSnapshot,
  DemoScenario,
  EngineStatus,
  PathFinding,
} from './types';
import { fetchDemoScenarios, fetchHealth, importConfiguration, runAnalysis } from './api/client';
import { Sidebar, NavTab } from './components/Sidebar';
import { TopNav } from './components/TopNav';
import { KPICards } from './components/KPICards';
import { GraphExplorer } from './components/GraphExplorer';
import { FindingsTable } from './components/FindingsTable';
import { FindingDetailDrawer } from './components/FindingDetailDrawer';
import { SimulateFixModal } from './components/SimulateFixModal';
import { CompareSnapshots, getSnapshotChangeCount } from './components/CompareSnapshots';
import { CIReportView } from './components/CIReportView';
import { PolicyList } from './components/PolicyList';
import { AlertCircle, RefreshCw } from 'lucide-react';

const emptySnapshot = (): ConfigurationSnapshot => ({ agents: [], tools: [], identities: [], resources: [], destinations: [], contexts: [], policies: [] });

const applyRecommendedEdge = (snapshot: ConfigurationSnapshot, edge: [string, string, string]): ConfigurationSnapshot => {
  const [source, relationship, target] = edge;
  const corrected = structuredClone(snapshot);
  if (relationship === 'CAN_READ') corrected.identities = corrected.identities.map(identity => identity.id === source ? { ...identity, can_read: identity.can_read.filter(id => id !== target) } : identity);
  else if (relationship === 'CAN_SEND_TO') corrected.identities = corrected.identities.map(identity => identity.id === source ? { ...identity, can_send_to: identity.can_send_to.filter(id => id !== target) } : identity);
  else if (relationship === 'USES_TOOL') corrected.agents = corrected.agents.map(agent => agent.id === source ? { ...agent, tools: agent.tools.filter(id => id !== target) } : agent);
  else if (relationship === 'AUTHENTICATES_AS') corrected.tools = corrected.tools.map(tool => tool.id === source && tool.identity_id === target ? { ...tool, identity_id: undefined } : tool);
  else throw new Error(`Unsupported remediation relationship: ${relationship}`);
  return corrected;
};

export function App({ allowUpload = true }: { allowUpload?: boolean }) {
  const [currentTab, setCurrentTab] = useState<NavTab>('overview');
  const [scenarios, setScenarios] = useState<DemoScenario[]>([]);
  const [activeScenarioId, setActiveScenarioId] = useState<string>('scenario-risky');
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const [baselineSnapshot, setBaselineSnapshot] = useState<ConfigurationSnapshot | null>(null);
  const [engineStatus, setEngineStatus] = useState<EngineStatus | null>(null);

  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [initialAnalysis, setInitialAnalysis] = useState<AnalysisResult | null>(null);
  const [initialCandidate, setInitialCandidate] = useState<DemoScenario['candidate'] | null>(null);
  const [currentCandidate, setCurrentCandidate] = useState<DemoScenario['candidate'] | null>(null);
  const [selectedFinding, setSelectedFinding] = useState<PathFinding | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSimulateModalOpen, setIsSimulateModalOpen] = useState(false);
  const [findingToFix, setFindingToFix] = useState<PathFinding | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initial load
  useEffect(() => {
    async function init() {
      try {
        setIsLoading(true);
        const [healthData, scens] = await Promise.all([
          fetchHealth().catch(() => ({
            engine: { falkordb_connected: false, engine_mode: 'in_memory' }
          })),
          fetchDemoScenarios(),
        ]);

        if (healthData && healthData.engine) {
          setEngineStatus(healthData.engine);
        }
        setScenarios(scens);

        // Run default scenario
        const defaultScen = scens.find(s => s.id === 'scenario-risky') || scens[0];
        if (defaultScen) {
          setActiveScenarioId(defaultScen.id);
          setBaselineSnapshot(defaultScen.baseline);
          setInitialCandidate(defaultScen.candidate);
          setCurrentCandidate(defaultScen.candidate);
          const res = await runAnalysis(defaultScen.baseline, defaultScen.candidate, defaultScen.id);
          setAnalysis(res);
          setInitialAnalysis(res);
          if (res.findings.length > 0) {
            setSelectedFinding(res.findings[0]);
          }
        }
      } catch (err: any) {
        setError(err.message || 'Initialization failed');
      } finally {
        setIsLoading(false);
      }
    }
    init();
  }, []);

  const handleSelectScenario = async (scenId: string) => {
    setActiveScenarioId(scenId);
    const scen = scenarios.find(s => s.id === scenId);
    if (!scen) return;

    try {
      setIsLoading(true);
      setError(null);
      setUploadedName(null);
      setBaselineSnapshot(scen.baseline);
      setInitialCandidate(scen.candidate);
      setCurrentCandidate(scen.candidate);
      const res = await runAnalysis(scen.baseline, scen.candidate, scen.id);
      setAnalysis(res);
      setInitialAnalysis(res);
      setSelectedFinding(res.findings.length > 0 ? res.findings[0] : null);
      setIsDrawerOpen(false);
    } catch (err: any) {
      setError(err.message || 'Failed to analyze scenario');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReRun = async () => {
    if (!baselineSnapshot || !currentCandidate) return;
    try {
      setIsLoading(true);
      const res = await runAnalysis(baselineSnapshot, currentCandidate, activeScenarioId);
      setAnalysis(res);
      setSelectedFinding(res.findings.length > 0 ? res.findings[0] : null);
      setIsDrawerOpen(false);
    } catch (err: any) {
      setError(err.message || 'Re-run analysis failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectFinding = (f: PathFinding) => {
    setSelectedFinding(f);
    setIsDrawerOpen(true);
  };

  const handleOpenSimulateFix = (f: PathFinding) => {
    setFindingToFix(f);
    setIsSimulateModalOpen(true);
  };

  const handleApplyFix = async (edge: [string, string, string]) => {
    if (!baselineSnapshot || !currentCandidate) throw new Error('No active configuration to update');
    const corrected = applyRecommendedEdge(currentCandidate, edge);
    setIsLoading(true);
    setError(null);
    try {
      const verified = await runAnalysis(baselineSnapshot, corrected, activeScenarioId);
      setCurrentCandidate(corrected);
      setAnalysis(verified);
      setSelectedFinding(verified.findings[0] ?? null);
      setIsDrawerOpen(false);
    } catch (err: any) {
      throw new Error(err.message || 'Corrected configuration analysis failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUploadConfiguration = async (file: File) => {
    try {
      setIsLoading(true);
      setError(null);
      const input = JSON.parse(await file.text());
      const candidate = await importConfiguration(input);
      const baseline = emptySnapshot();
      const result = await runAnalysis(baseline, candidate, 'uploaded');
      setActiveScenarioId('uploaded');
      setUploadedName(file.name);
      setBaselineSnapshot(baseline);
      setInitialCandidate(candidate);
      setCurrentCandidate(candidate);
      setInitialAnalysis(result);
      setAnalysis(result);
      setSelectedFinding(result.findings[0] ?? null);
      setIsDrawerOpen(false);
      setCurrentTab('overview');
    } catch (err: any) {
      setError(err.message || 'Could not load configuration JSON');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyRecommendedFixes = async () => {
    if (!baselineSnapshot || !currentCandidate || !analysis) return;
    const active = analysis.findings.filter(f => ['new', 'pre_existing', 'needs_review'].includes(f.status));
    const edges = [...new Map(active.flatMap(f => f.remediation_targets.slice(0, 1).map(target => [target.edge.join('|'), target.edge] as const))).values()];
    if (!edges.length) return;
    try {
      setIsLoading(true);
      setError(null);
      const corrected = edges.reduce((snapshot, edge) => applyRecommendedEdge(snapshot, edge), currentCandidate);
      const verified = await runAnalysis(baselineSnapshot, corrected, activeScenarioId);
      setCurrentCandidate(corrected);
      setAnalysis(verified);
      setSelectedFinding(verified.findings[0] ?? null);
      setIsDrawerOpen(false);
      setCurrentTab('changes');
    } catch (err: any) {
      setError(err.message || 'Could not apply and verify recommended fixes');
    } finally {
      setIsLoading(false);
    }
  };

  const graphDiffCount = baselineSnapshot && currentCandidate ? getSnapshotChangeCount(baselineSnapshot, currentCandidate) : 0;
  const noRelevantChanges = graphDiffCount === 0;

  return (
    <div className="app-shell flex h-screen bg-[#FAFAFA] text-[#111827] overflow-hidden selection:bg-[#E5E7EB] select-none font-sans">
      {/* Navigation Rail */}
      <Sidebar
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        changesCount={graphDiffCount}
      />

      {/* Main Workbench Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden select-text">
        {/* Command Bar */}
        <TopNav
          scenarios={scenarios}
          activeScenarioId={activeScenarioId}
          onSelectScenario={handleSelectScenario}
          onReRunAnalysis={handleReRun}
          isLoading={isLoading}
          onUploadConfiguration={allowUpload ? handleUploadConfiguration : undefined}
          uploadedName={uploadedName}
        />

        {/* Workbench Content */}
        <main className="app-main flex-1 overflow-y-auto p-3 sm:p-6 space-y-6">
          {error && (
            <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] rounded-[4px] text-xs font-sans flex items-center gap-2">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {isLoading && !analysis ? (
            <div className="flex flex-col items-center justify-center h-96 text-[#6B7280] space-y-3">
              <RefreshCw size={24} className="animate-spin text-[#4B5563]" />
              <div className="text-xs font-sans font-medium">
                Loading the analysis…
              </div>
            </div>
          ) : analysis ? (
            <>
              {/* Merged Overview & Graph View */}
              {currentTab === 'overview' && (
                <div className="space-y-5">
                  <KPICards
                    summary={analysis.summary}
                    ciStatus={analysis.ci_status}
                    engineMode={engineStatus?.engine_mode}
                    noRelevantChanges={noRelevantChanges}
                  />

                  {analysis.findings.some(f => ['new', 'pre_existing', 'needs_review'].includes(f.status)) && (
                    <button onClick={handleApplyRecommendedFixes} disabled={isLoading} className="w-full sm:w-auto px-4 py-2.5 bg-[#111827] hover:bg-[#1F2937] text-white rounded-[4px] text-xs font-semibold disabled:opacity-50">
                      {isLoading ? 'Applying fixes and rechecking…' : 'Apply recommended fixes and recheck'}
                    </button>
                  )}

                  <GraphExplorer
                    graphData={analysis.candidate_graph}
                    highlightedNodeIds={selectedFinding?.path_node_ids ?? []}
                    highlightedEdgeIds={selectedFinding?.path_edge_ids ?? []}
                    title="Data-flow map"
                  />

                  <section aria-label="Key findings" className="space-y-3">
                    <div className="flex items-baseline justify-between border-b border-[#E5E7EB] pb-2">
                      <h2 className="text-[15px] font-semibold text-[#111827]">Key findings</h2>
                      <span className="text-xs text-[#6B7280]">{analysis.findings.length} total</span>
                    </div>
                    <FindingsTable
                      findings={analysis.findings}
                      selectedFindingId={selectedFinding?.id}
                      onSelectFinding={handleSelectFinding}
                      onSimulateFix={handleOpenSimulateFix}
                    />
                  </section>

                </div>
              )}

              {/* Tab: Compare Snapshots */}
              {currentTab === 'changes' && baselineSnapshot && currentCandidate && initialCandidate && initialAnalysis && (
                <CompareSnapshots
                  baseline={baselineSnapshot}
                  initialCandidate={initialCandidate}
                  candidate={currentCandidate}
                  initialAnalysis={initialAnalysis}
                  currentAnalysis={analysis}
                />
              )}

              {currentTab === 'rules' && <PolicyList />}

              {/* Tab: Reports & SARIF */}
              {currentTab === 'report' && <CIReportView analysis={analysis} />}
            </>
          ) : null}
        </main>
      </div>

      {/* Path Witness Detail Drawer */}
      <FindingDetailDrawer
        finding={isDrawerOpen ? selectedFinding : null}
        onClose={() => setIsDrawerOpen(false)}
        onSimulateFix={handleOpenSimulateFix}
      />

      {/* Counterfactual Remediation Simulator */}
      {baselineSnapshot && currentCandidate && analysis && (
        <SimulateFixModal
          scanId={analysis?.scan_id ?? ''}
          candidateSnapshot={currentCandidate}
          finding={findingToFix}
          isOpen={isSimulateModalOpen}
          onClose={() => setIsSimulateModalOpen(false)}
          onApplyFix={handleApplyFix}
        />
      )}
    </div>
  );
}
