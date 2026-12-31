import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';

const sentenceCase = (val?: string) => {
  if (!val) return '';
  const spaced = val.replace(/_/g, ' ').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

const describeNode = (data: Record<string, unknown>) => Object.entries(data)
  .filter(([, value]) => value !== undefined && value !== null && value !== '')
  .map(([key, value]) => `${sentenceCase(key)}: ${typeof value === 'string' ? value : JSON.stringify(value)}`)
  .join('\n');

export const AgentNode = memo(({ data, selected }: any) => (
  <div
    className={`px-3.5 py-2.5 rounded-[4px] bg-white border transition-colors w-[290px] ${
      selected
        ? 'border-[#111827] ring-1 ring-[#111827]/20'
        : 'border-[#E5E7EB] hover:border-[#D1D5DB]'
    }`}
  >
    <Handle type="target" position={Position.Left} className="!bg-white !w-2 !h-2 !border !border-[#9CA3AF]" />
    <div className="hidden">
      <span className="text-xs font-sans font-medium text-[#6B7280]">Agent</span>
      {data.framework && (
        <span className="text-[11px] font-sans px-1.5 py-0.5 bg-white text-[#4B5563] rounded-[4px] border border-[#E5E7EB]">
          {data.framework}
        </span>
      )}
    </div>
    <div title={describeNode(data)} className="font-sans font-semibold text-xs text-[#111827] leading-snug line-clamp-2 break-words">
      {data.label}
    </div>
    {data.nodeId && data.nodeId !== data.label && (
      <div className="font-mono text-[11px] text-[#6B7280] mt-0.5 truncate">{data.nodeId}</div>
    )}
    <Handle type="source" position={Position.Right} className="!bg-white !w-2 !h-2 !border !border-[#9CA3AF]" />
  </div>
));

export const AgentContextNode = memo(({ data, selected }: any) => (
  <div
    className={`px-3.5 py-2.5 rounded-[4px] bg-white border transition-colors w-[290px] ${
      selected
        ? 'border-[#111827] ring-1 ring-[#111827]/20'
        : 'border-[#E5E7EB] hover:border-[#D1D5DB]'
    }`}
  >
    <Handle type="target" position={Position.Left} className="!bg-white !w-2 !h-2 !border !border-[#9CA3AF]" />
    <div className="hidden">
      <span className="text-xs font-sans font-medium text-[#6B7280]">Context</span>
      <span className="text-[11px] font-sans px-1.5 py-0.5 bg-white text-[#4B5563] rounded-[4px] border border-[#E5E7EB]">
        {data.is_shared === false ? 'Isolated' : 'Shared'}
      </span>
    </div>
    <div title={describeNode(data)} className="font-sans font-semibold text-xs text-[#111827] leading-snug line-clamp-2 break-words">
      {data.label}
    </div>
    {data.nodeId && data.nodeId !== data.label && (
      <div className="font-mono text-[11px] text-[#6B7280] mt-0.5 truncate">{data.nodeId}</div>
    )}
    <Handle type="source" position={Position.Right} className="!bg-white !w-2 !h-2 !border !border-[#9CA3AF]" />
  </div>
));

export const ToolNode = memo(({ data, selected }: any) => (
  <div
    className={`px-3.5 py-2.5 rounded-[4px] bg-white border transition-colors w-[290px] ${
      selected
        ? 'border-[#111827] ring-1 ring-[#111827]/20'
        : 'border-[#E5E7EB] hover:border-[#D1D5DB]'
    }`}
  >
    <Handle type="target" position={Position.Left} className="!bg-white !w-2 !h-2 !border !border-[#9CA3AF]" />
    <div className="hidden">
      <span className="text-xs font-sans font-medium text-[#6B7280]">Tool</span>
      <span className="text-[11px] font-sans px-1.5 py-0.5 rounded-[4px] bg-white text-[#4B5563] border border-[#E5E7EB]">
        {sentenceCase(data.kind || 'tool')}
      </span>
    </div>
    <div title={describeNode(data)} className="font-sans font-semibold text-xs text-[#111827] leading-snug line-clamp-2 break-words">
      {data.label}
    </div>
    {data.nodeId && data.nodeId !== data.label && (
      <div className="font-mono text-[11px] text-[#6B7280] mt-0.5 truncate">{data.nodeId}</div>
    )}
    <Handle type="source" position={Position.Right} className="!bg-white !w-2 !h-2 !border !border-[#9CA3AF]" />
  </div>
));

export const IdentityNode = memo(({ data, selected }: any) => (
  <div
    className={`px-3.5 py-2.5 rounded-[4px] bg-white border transition-colors w-[290px] ${
      selected
        ? 'border-[#111827] ring-1 ring-[#111827]/20'
        : 'border-[#E5E7EB] hover:border-[#D1D5DB]'
    }`}
  >
    <Handle type="target" position={Position.Left} className="!bg-white !w-2 !h-2 !border !border-[#9CA3AF]" />
    <div className="hidden">
      <span className="text-xs font-sans font-medium text-[#6B7280]">Identity</span>
      <span className="text-[11px] font-sans px-1.5 py-0.5 bg-white text-[#4B5563] rounded-[4px] border border-[#E5E7EB]">
        {sentenceCase(data.principal_type || 'service_account')}
      </span>
    </div>
    <div title={describeNode(data)} className="font-sans font-semibold text-xs text-[#111827] leading-snug line-clamp-2 break-words">
      {data.label}
    </div>
    {data.nodeId && data.nodeId !== data.label && (
      <div className="font-mono text-[11px] text-[#6B7280] mt-0.5 truncate">{data.nodeId}</div>
    )}
    <Handle type="source" position={Position.Right} className="!bg-white !w-2 !h-2 !border !border-[#9CA3AF]" />
  </div>
));

export const ResourceNode = memo(({ data, selected }: any) => {
  const isRestricted = data.classification === 'restricted';

  return (
    <div
      className={`px-3.5 py-2.5 rounded-[4px] bg-white border transition-colors w-[290px] ${
        selected
          ? isRestricted
            ? 'border-[#B91C1C] ring-1 ring-[#B91C1C]/20'
            : 'border-[#111827] ring-1 ring-[#111827]/20'
          : isRestricted
          ? 'border-[#FECACA] hover:border-[#B91C1C]'
          : 'border-[#E5E7EB] hover:border-[#D1D5DB]'
      }`}
    >
      <Handle type="target" position={Position.Left} className="!bg-white !w-2 !h-2 !border !border-[#9CA3AF]" />
      <div className="hidden">
        <span className="text-xs font-sans font-medium text-[#6B7280]">Source</span>
        <span
          className={`text-[11px] font-sans px-1.5 py-0.5 rounded-[4px] border font-medium ${
            isRestricted
              ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
              : 'bg-white text-[#4B5563] border-[#E5E7EB]'
          }`}
        >
          {sentenceCase(data.classification || 'unknown')}
        </span>
      </div>
      <div title={describeNode(data)} className="font-sans font-semibold text-xs text-[#111827] leading-snug line-clamp-2 break-words">
        {data.label}
      </div>
      {data.nodeId && data.nodeId !== data.label && (
        <div className="font-mono text-[11px] text-[#6B7280] mt-0.5 truncate">{data.nodeId}</div>
      )}
      <Handle type="source" position={Position.Right} className="!bg-white !w-2 !h-2 !border !border-[#9CA3AF]" />
    </div>
  );
});

export const DestinationNode = memo(({ data, selected }: any) => {
  const isExternal = data.trust === 'external' || data.trust === 'untrusted';

  return (
    <div
      className={`px-3.5 py-2.5 rounded-[4px] bg-white border transition-colors w-[290px] ${
        selected
          ? isExternal
            ? 'border-[#B91C1C] ring-1 ring-[#B91C1C]/20'
            : 'border-[#111827] ring-1 ring-[#111827]/20'
          : isExternal
          ? 'border-[#FECACA] hover:border-[#B91C1C]'
          : 'border-[#E5E7EB] hover:border-[#D1D5DB]'
      }`}
    >
      <Handle type="target" position={Position.Left} className="!bg-white !w-2 !h-2 !border !border-[#9CA3AF]" />
      <div className="hidden">
        <span className="text-xs font-sans font-medium text-[#6B7280]">Sink</span>
        <span
          className={`text-[11px] font-sans px-1.5 py-0.5 rounded-[4px] border font-medium ${
            isExternal
              ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
              : 'bg-white text-[#4B5563] border-[#E5E7EB]'
          }`}
        >
          {sentenceCase(data.trust || 'external')}
        </span>
      </div>
      <div title={describeNode(data)} className="font-sans font-semibold text-xs text-[#111827] leading-snug line-clamp-2 break-words">
        {data.label}
      </div>
      {data.nodeId && data.nodeId !== data.label && (
        <div className="font-mono text-[11px] text-[#6B7280] mt-0.5 truncate">{data.nodeId}</div>
      )}
      <Handle type="source" position={Position.Right} className="!bg-white !w-2 !h-2 !border !border-[#9CA3AF]" />
    </div>
  );
});

export const DataClassNode = memo(({ data }: any) => {
  const isRestricted = (data.level || data.label || '').toLowerCase() === 'restricted';

  return (
    <div
      className={`px-3.5 py-2 rounded-[4px] bg-white border flex items-center justify-between gap-2 text-xs font-sans min-w-[190px] w-auto ${
        isRestricted ? 'border-[#FECACA]' : 'border-[#E5E7EB]'
      }`}
    >
      <Handle type="target" position={Position.Left} className="!bg-white !w-2 !h-2 !border !border-[#9CA3AF]" />
      <span className="text-[#6B7280]">Class</span>
      <span className={`font-medium ${isRestricted ? 'text-[#B91C1C]' : 'text-[#111827]'}`}>
        {sentenceCase(data.level || data.label)}
      </span>
      <Handle type="source" position={Position.Right} className="!bg-white !w-2 !h-2 !border !border-[#9CA3AF]" />
    </div>
  );
});

export const nodeTypes = {
  Agent: AgentNode,
  AgentContext: AgentContextNode,
  Tool: ToolNode,
  Identity: IdentityNode,
  Resource: ResourceNode,
  Destination: DestinationNode,
  DataClass: DataClassNode,
};
