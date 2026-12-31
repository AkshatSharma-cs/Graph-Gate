import React, { useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  BackgroundVariant,
  Node,
  Edge,
  MarkerType,
  ReactFlowInstance,
  Viewport,
} from '@xyflow/react';
import { GraphData } from '../types';
import { nodeTypes } from './CustomNodes';
import { WorkspaceGraphNode } from './WorkspaceGraphNode';
import { Eye, Maximize, ZoomIn, ZoomOut } from 'lucide-react';

interface GraphExplorerProps {
  graphData: GraphData;
  highlightedNodeIds?: string[];
  highlightedEdgeIds?: string[];
  title?: string;
  workspace?: boolean;
  viewport?: Viewport;
  selectedId?: string;
  layoutGraph?: GraphData;
  onViewportChange?: (viewport: Viewport) => void;
  onNodeClick?: (nodeId: string, nodeData: any) => void;
}

const formatRelationship = (rel: string) => rel.toLowerCase().replace(/_/g, ' ');
const workspaceNodeTypes = { workspaceEntity: WorkspaceGraphNode };
const emptyHighlights: string[] = [];

export const GraphExplorer: React.FC<GraphExplorerProps> = ({
  graphData,
  highlightedNodeIds = emptyHighlights,
  highlightedEdgeIds = emptyHighlights,
  title = "Agent access paths",
  workspace = false,
  viewport,
  selectedId,
  layoutGraph,
  onViewportChange,
  onNodeClick,
}) => {
  const [showAll, setShowAll] = useState(false);
  const [flow, setFlow] = useState<ReactFlowInstance | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);

  useEffect(() => { if (!workspace) void flow?.fitView({ padding: 0.1 }); }, [graphData, flow, workspace]);

  // Layout calculation
  const { nodes, edges } = useMemo(() => {
    const hasHighlight = highlightedNodeIds.length > 0 || highlightedEdgeIds.length > 0 || Boolean(selectedId);

    const typeColumnMap: Record<string, number> = workspace ? {
      AgentContext: 0, Agent: 0, Tool: 1, Identity: 2,
      Resource: 3, Destination: 3, DataClass: 4,
    } : {
      DataClass: 0,
      Resource: 1,
      Identity: 2,
      Tool: 3,
      AgentContext: 4,
      Agent: 5,
      Destination: 8,
    };

    const typeCounters: Record<number, number> = {};
    const flowNodes: Node[] = [];

    const filteredNodes = layoutGraph?.nodes ?? graphData.nodes;
    const positioned = new Map<string, Node['position']>();
    const highlightedNodes = new Set(highlightedNodeIds);
    const highlightedEdges = new Set(highlightedEdgeIds);
    const connections = new Set<string>();
    const identitiesWithReads = new Set<string>();
    for (const edge of graphData.edges) {
      if (edge.relationship === 'CAN_READ') identitiesWithReads.add(edge.source);
      if (highlightedEdges.has(edge.id)) {
        connections.add(edge.source);
        connections.add(edge.target);
      }
      if (edge.source === selectedId) connections.add(edge.target);
      if (edge.target === selectedId) connections.add(edge.source);
    }

    const visibleNodeIds = new Set(graphData.nodes.map(n => n.id));

    filteredNodes.forEach((n) => {
      let col = typeColumnMap[n.node_type] ?? 4;

      if (!workspace && n.node_type === 'Tool' && n.data?.kind === 'send') {
        col = 6;
      } else if (!workspace && n.node_type === 'Identity' && !identitiesWithReads.has(n.id)) {
        col = 7;
      }

      typeCounters[col] = (typeCounters[col] || 0) + 1;
      const rowIdx = typeCounters[col] - 1;

      const isNodeHighlighted = highlightedNodes.has(n.id) || n.id === selectedId;
      const isRelated = connections.has(n.id);
      const position = {
        x: col * (workspace ? 255 : 380) + 40,
        y: rowIdx * (workspace ? 104 : 130) + 40,
      };
      positioned.set(n.id, position);
      if (!visibleNodeIds.has(n.id)) return;

      flowNodes.push({
        id: n.id,
        type: workspace ? 'workspaceEntity' : n.node_type,
        position,
        selected: workspace ? n.id === selectedId : undefined,
        data: {
          ...n.data,
          label: n.label,
          nodeId: n.id,
          nodeType: n.node_type,
          connected: workspace && isRelated,
        },
        style: {
          opacity: !workspace && hasHighlight && !showAll ? (isNodeHighlighted || isRelated ? 1 : 0.4) : 1,
        },
      });
    });

    const flowEdges: Edge[] = [];

    graphData.edges.forEach((e) => {
      if (!visibleNodeIds.has(e.source) || !visibleNodeIds.has(e.target)) return;

      const selectedEdge = Boolean(selectedId && (e.source === selectedId || e.target === selectedId));
      const isEdgeHighlighted = highlightedEdges.has(e.id) || selectedEdge;
      const color = selectedEdge ? '#1a5b93' : isEdgeHighlighted ? '#B91C1C' : '#8190a2';
      const isHovered = hoveredEdgeId === e.id;
      const isMuted = hasHighlight && !showAll && !isEdgeHighlighted && !isHovered;
      const from = positioned.get(e.source)!;
      const to = positioned.get(e.target)!;
      const sides = from.x < to.x ? ['right', 'left'] : from.x > to.x ? ['left', 'right'] :
        from.y < to.y ? ['bottom', 'top'] : ['top', 'bottom'];

      flowEdges.push({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: workspace ? 'out-' + sides[0] : undefined,
        targetHandle: workspace ? 'in-' + sides[1] : undefined,
        type: workspace ? 'smoothstep' : undefined,
        animated: false,
        zIndex: isHovered ? 1000 : isEdgeHighlighted ? 10 : 1,
        focusable: true,
        label: formatRelationship(e.relationship),
        labelStyle: {
          fontSize: '11px',
          fontFamily: "'Inter', sans-serif",
          fontWeight: 500,
          fill: selectedEdge ? '#1a5b93' : isEdgeHighlighted ? '#B91C1C' : '#374151',
        },
        labelBgStyle: {
          fill: '#FFFFFF',
          fillOpacity: 0.98,
          stroke: selectedEdge ? '#acc9e1' : isEdgeHighlighted ? '#FECACA' : '#E5E7EB',
          strokeWidth: 1,
        },
        labelBgPadding: [6, 3],
        labelBgBorderRadius: 4,
        style: {
          stroke: isMuted ? (workspace ? '#a2afbe' : '#E5E7EB') : color,
          strokeWidth: isEdgeHighlighted ? 2 : 1.5,
          opacity: isMuted && !workspace ? 0.35 : 1,
        },
        className: selectedEdge ? 'gg-map-connected' : isEdgeHighlighted ? 'risky-edge-path' : '',
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isMuted ? (workspace ? '#a2afbe' : '#E5E7EB') : color,
          width: 14,
          height: 14,
        },
      });
    });

    return { nodes: flowNodes, edges: flowEdges };
  }, [graphData, highlightedNodeIds, highlightedEdgeIds, showAll, hoveredEdgeId, workspace, selectedId, layoutGraph]);

  return (
    <section aria-label={title} className={`flex flex-col bg-[#FAFAFA] border border-[#E5E7EB] overflow-hidden ${
      workspace ? 'gg-map-canvas' : 'h-[460px] sm:h-[520px]'
    }`}>
      {/* Workbench Toolbar */}
      <div className="flex flex-wrap gap-2 items-center justify-between px-3 sm:px-5 py-3 bg-white border-b border-[#E5E7EB] select-none">
        <div className="flex items-center gap-3">
          <span className="font-sans text-xs text-[#111827] font-semibold">
            {title}
          </span>
          <span className="text-xs text-[#6B7280] font-sans tabular-nums">
            {nodes.length} nodes · {edges.length} edges
          </span>
          <span className="text-xs text-[#526075] hidden sm:inline">
            Hover or focus an edge for its label
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {highlightedNodeIds.length > 0 && !showAll && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] rounded-[4px] text-xs font-sans font-medium">
              <span>Risk path</span>
            </div>
          )}

          {highlightedNodeIds.length > 0 ? <button
            onClick={() => setShowAll(!showAll)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[4px] border transition-colors cursor-pointer ${
              showAll
                ? 'bg-[#111827] text-white border-[#111827]'
                : 'bg-white border-[#E5E7EB] text-[#111827] hover:bg-[#F9FAFB]'
            }`}
          >
            <Eye size={13} />
            <span>{showAll ? 'Highlight risk path' : 'Show all'}</span>
          </button> : !workspace && <span className="text-xs text-[#6B7280]">No active risk path was identified.</span>}
          {workspace && <>
            <button disabled={!flow} onClick={() => void flow?.zoomIn()} aria-label="Zoom in" title="Zoom in"><ZoomIn size={15} /></button>
            <button disabled={!flow} onClick={() => void flow?.zoomOut()} aria-label="Zoom out" title="Zoom out"><ZoomOut size={15} /></button>
          </>}
          <button disabled={!flow} onClick={() => void flow?.fitView({ padding: 0.1 })} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#E5E7EB] text-[#111827] hover:bg-[#F9FAFB]" aria-label="Fit graph">
            <Maximize size={13} /><span>Fit graph</span>
          </button>
        </div>
      </div>

      {/* React Flow Canvas */}
      <div className="flex-1 min-h-0 w-full relative bg-[#FAFAFA]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          edgesFocusable
          nodesDraggable={!workspace}
          nodeTypes={workspace ? workspaceNodeTypes : nodeTypes}
          nodesConnectable={!workspace}
          onNodeClick={(_, node) => onNodeClick && onNodeClick(node.id, node.data)}
          onEdgeMouseEnter={(_, edge) => setHoveredEdgeId(edge.id)}
          onEdgeMouseLeave={() => setHoveredEdgeId(null)}
          onInit={setFlow}
          defaultViewport={viewport}
          onMoveEnd={(_, view) => onViewportChange?.(view)}
          fitView={!viewport}
          fitViewOptions={{ padding: 0.12 }}
          minZoom={0.2}
          maxZoom={1.5}
          proOptions={{ hideAttribution: true }}
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#E5E7EB" />
          {!workspace && <><Controls showInteractive={false} />
            <MiniMap
            nodeStrokeColor="#E5E7EB"
            nodeColor="#FFFFFF"
            maskColor="rgba(250, 250, 250, 0.75)"
            />
          </>}
        </ReactFlow>
      </div>
    </section>
  );
};
