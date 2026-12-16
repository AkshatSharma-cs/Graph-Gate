import React, { useEffect, useState } from 'react';
import {
  AnalysisResult,
  DemoScenario,
  EngineStatus,
  PathFinding,
} from './types';
import { fetchDemoScenarios, fetchHealth, runAnalysis } from './api/client';
import { Sidebar, NavTab } from './components/Sidebar';
import { TopNav } from './components/TopNav';
import { KPICards } from './components/KPICards';
import { GraphExplorer } from './components/GraphExplorer';
import { FindingsTable } from './components/FindingsTable';
import { FindingDetailDrawer } from './components/FindingDetailDrawer';
import { SimulateFixModal } from './components/SimulateFixModal';
import { CompareSnapshots } from './components/CompareSnapshots';
import { CIReportView } from './components/CIReportView';
import { PolicyList } from './components/PolicyList';
import { AlertCircle, RefreshCw } from 'lucide-react';

export function App() {
  const [currentTab, setCurrentTab] = useState<NavTab>('overview');
  const [scenarios, setScenarios] = useState<DemoScenario[]>([]);
  const [activeScenarioId, setActiveScenarioId] = useState<string>('scenario-risky');
  const [engineStatus, setEngineStatus] = useState<EngineStatus | null>(null);

  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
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
          const res = await runAnalysis(defaultScen.baseline, defaultScen.candidate, defaultScen.id);
          setAnalysis(res);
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
      const res = await runAnalysis(scen.baseline, scen.candidate, scen.id);
      setAnalysis(res);
      setSelectedFinding(res.findings.length > 0 ? res.findings[0] : null);
      setIsDrawerOpen(false);
    } catch (err: any) {
      setError(err.message || 'Failed to analyze scenario');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReRun = async () => {
    const scen = scenarios.find(s => s.id === activeScenarioId);
    if (!scen) return;
    try {
      setIsLoading(true);
      const res = await runAnalysis(scen.baseline, scen.candidate, scen.id);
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

  const activeScenario = scenarios.find(s => s.id === activeScenarioId);

  return (
    <div className="app-shell flex h-screen bg-[#FAFAFA] text-[#111827] overflow-hidden selection:bg-[#E5E7EB] select-none font-sans">
      {/* Navigation Rail */}
      <Sidebar
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        engineStatus={engineStatus}
        violationsCount={analysis?.summary.new_violations_count ?? 0}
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
          ciStatus={analysis?.ci_status ?? 'pass'}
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
                Checking agent access paths...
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
                  />

                  <section aria-labelledby="findings-heading" className="space-y-3">
                    <div className="flex items-baseline justify-between border-b border-[#E5E7EB] pb-2">
                      <h2 id="findings-heading" className="text-[15px] font-semibold text-[#111827]">Key findings</h2>
                      <span className="text-xs text-[#6B7280]">{analysis.findings.length} total</span>
                    </div>
                    <FindingsTable
                      findings={analysis.findings}
                      selectedFindingId={selectedFinding?.id}
                      onSelectFinding={handleSelectFinding}
                      onSimulateFix={handleOpenSimulateFix}
                    />
                  </section>

                  <GraphExplorer
                    graphData={analysis.candidate_graph}
                    highlightedNodeIds={selectedFinding?.path_node_ids ?? []}
                    highlightedEdgeIds={selectedFinding?.path_edge_ids ?? []}
                    title="Agent access paths"
                  />

                </div>
              )}

              {/* Tab: Compare Snapshots */}
              {currentTab === 'compare' && activeScenario && (
                <CompareSnapshots
                  baseline={activeScenario.baseline}
                  candidate={activeScenario.candidate}
                />
              )}

              {/* Tab: Findings */}
              {currentTab === 'findings' && (
                <div className="space-y-4">
                  <FindingsTable
                    findings={analysis.findings}
                    selectedFindingId={selectedFinding?.id}
                    onSelectFinding={handleSelectFinding}
                    onSimulateFix={handleOpenSimulateFix}
                  />
                </div>
              )}

              {/* Tab: Policies */}
              {currentTab === 'policies' && <PolicyList />}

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
      {activeScenario && (
        <SimulateFixModal
          scanId={analysis?.scan_id ?? ''}
          candidateSnapshot={activeScenario.candidate}
          finding={findingToFix}
          isOpen={isSimulateModalOpen}
          onClose={() => setIsSimulateModalOpen(false)}
        />
      )}
    </div>
  );
}
