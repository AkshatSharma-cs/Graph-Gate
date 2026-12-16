import React, { useMemo, useState } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  BackgroundVariant,
  Node,
  Edge,
  MarkerType,
} from '@xyflow/react';
import { GraphData } from '../types';
import { nodeTypes } from './CustomNodes';
import { Eye } from 'lucide-react';

interface GraphExplorerProps {
  graphData: GraphData;
  highlightedNodeIds?: string[];
  highlightedEdgeIds?: string[];
  title?: string;
  onNodeClick?: (nodeId: string, nodeData: any) => void;
}

const formatRelationship = (rel: string) => rel.toLowerCase().replace(/_/g, ' ');

export const GraphExplorer: React.FC<GraphExplorerProps> = ({
  graphData,
  highlightedNodeIds = [],
  highlightedEdgeIds = [],
  title = "Agent access paths",
  onNodeClick,
}) => {
  const [onlyRisky, setOnlyRisky] = useState(false);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);

  // Layout calculation
  const { nodes, edges } = useMemo(() => {
    const hasHighlight = highlightedNodeIds.length > 0 || highlightedEdgeIds.length > 0;

    const typeColumnMap: Record<string, number> = {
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

    const filteredNodes = onlyRisky
      ? graphData.nodes.filter(n => highlightedNodeIds.includes(n.id) || n.data?.classification === 'restricted')
      : graphData.nodes;

    const visibleNodeIds = new Set(filteredNodes.map(n => n.id));

    filteredNodes.forEach((n) => {
      let col = typeColumnMap[n.node_type] ?? 4;

      if (n.node_type === 'Tool' && n.data?.kind === 'send') {
        col = 6;
      } else if (n.node_type === 'Identity' && !graphData.edges.some(e => e.source === n.id && e.relationship === 'CAN_READ')) {
        col = 7;
      } else if (n.node_type === 'Destination') {
        col = 8;
      }

      typeCounters[col] = (typeCounters[col] || 0) + 1;
      const rowIdx = typeCounters[col] - 1;

      const isNodeHighlighted = highlightedNodeIds.includes(n.id);

      flowNodes.push({
        id: n.id,
        type: n.node_type,
        position: {
          x: col * 380 + 40,
          y: rowIdx * 130 + 40,
        },
        data: {
          ...n.data,
          label: n.label,
          nodeId: n.id,
        },
        selected: isNodeHighlighted,
        style: {
          opacity: hasHighlight && !isNodeHighlighted ? 0.35 : 1,
        },
      });
    });

    const flowEdges: Edge[] = [];

    graphData.edges.forEach((e) => {
      if (!visibleNodeIds.has(e.source) || !visibleNodeIds.has(e.target)) return;

      const isEdgeHighlighted = highlightedEdgeIds.includes(e.id) || e.is_risky;
      const isHovered = hoveredEdgeId === e.id;
      const isMuted = hasHighlight && !isEdgeHighlighted && !isHovered;

      flowEdges.push({
        id: e.id,
        source: e.source,
        target: e.target,
        animated: false,
        zIndex: isHovered ? 1000 : isEdgeHighlighted ? 10 : 1,
        focusable: true,
        label: formatRelationship(e.relationship),
        labelStyle: {
          fontSize: '11px',
          fontFamily: "'Inter', sans-serif",
          fontWeight: 500,
          fill: isEdgeHighlighted ? '#B91C1C' : '#374151',
        },
        labelBgStyle: {
          fill: '#FFFFFF',
          fillOpacity: 0.98,
          stroke: isEdgeHighlighted ? '#FECACA' : '#E5E7EB',
          strokeWidth: 1,
        },
        labelBgPadding: [6, 3],
        labelBgBorderRadius: 4,
        style: {
          stroke: isEdgeHighlighted ? '#B91C1C' : isMuted ? '#E5E7EB' : '#9CA3AF',
          strokeWidth: isEdgeHighlighted ? 2 : 1.5,
          opacity: isMuted ? 0.35 : 1,
        },
        className: isEdgeHighlighted ? 'risky-edge-path' : '',
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isEdgeHighlighted ? '#B91C1C' : isMuted ? '#E5E7EB' : '#9CA3AF',
          width: 14,
          height: 14,
        },
      });
    });

    return { nodes: flowNodes, edges: flowEdges };
  }, [graphData, highlightedNodeIds, highlightedEdgeIds, onlyRisky, hoveredEdgeId]);

  return (
    <section aria-label={title} className="flex flex-col h-[460px] sm:h-[520px] bg-[#FAFAFA] border border-[#E5E7EB] overflow-hidden">
      {/* Workbench Toolbar */}
      <div className="flex items-center justify-between px-5 py-3 bg-white border-b border-[#E5E7EB] select-none">
        <div className="flex items-center gap-3">
          <span className="font-sans text-xs text-[#111827] font-semibold">
            {title}
          </span>
          <span className="text-xs text-[#6B7280] font-sans tabular-nums">
            {nodes.length} nodes · {edges.length} edges
          </span>
          <span className="text-xs text-[#9CA3AF] hidden sm:inline">
            Hover an edge to inspect relationship
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {highlightedNodeIds.length > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] rounded-[4px] text-xs font-sans font-medium">
              <span>Risk path</span>
            </div>
          )}

          <button
            onClick={() => setOnlyRisky(!onlyRisky)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[4px] border transition-colors cursor-pointer ${
              onlyRisky
                ? 'bg-[#111827] text-white border-[#111827]'
                : 'bg-white border-[#E5E7EB] text-[#111827] hover:bg-[#F9FAFB]'
            }`}
          >
            <Eye size={13} />
            <span>{onlyRisky ? 'Show full graph' : 'Show risk path'}</span>
          </button>
        </div>
      </div>

      {/* React Flow Canvas */}
      <div className="flex-1 w-full h-full relative bg-[#FAFAFA]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          edgesFocusable
          nodeTypes={nodeTypes}
          onNodeClick={(_, node) => onNodeClick && onNodeClick(node.id, node.data)}
          onEdgeMouseEnter={(_, edge) => setHoveredEdgeId(edge.id)}
          onEdgeMouseLeave={() => setHoveredEdgeId(null)}
          fitView
          fitViewOptions={{ padding: 0.12 }}
          minZoom={0.2}
          maxZoom={1.5}
          proOptions={{ hideAttribution: true }}
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#E5E7EB" />
          <Controls showInteractive={false} />
          <MiniMap
            nodeStrokeColor="#E5E7EB"
            nodeColor="#FFFFFF"
            maskColor="rgba(250, 250, 250, 0.75)"
          />
        </ReactFlow>
      </div>
    </section>
  );
};
