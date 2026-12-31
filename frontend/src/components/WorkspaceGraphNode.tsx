import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';

import { workspaceCategories } from '../workspace/graphCategories';


const positions = [Position.Top, Position.Right, Position.Bottom, Position.Left];

export const WorkspaceGraphNode = memo(({ data, selected }: { data: Record<string, unknown>; selected?: boolean }) => {
  const type = data.nodeType as keyof typeof workspaceCategories;
  const { Icon, label, color } = workspaceCategories[type];
  return <div className="gg-map-node" data-category={color} data-selected={selected || undefined}
    data-connected={Boolean(data.connected) || undefined}>
    {positions.flatMap(position => [
      <Handle key={'out-' + position} id={'out-' + position} type="source" position={position} isConnectable={false} />,
      <Handle key={'in-' + position} id={'in-' + position} type="target" position={position} isConnectable={false} />,
    ])}
    <div className="gg-map-type"><Icon size={13} strokeWidth={1.8} />{label}</div>
    <strong title={String(data.label)}>{String(data.label)}</strong>
    {data.nodeId !== data.label && <code title={String(data.nodeId)}>{String(data.nodeId)}</code>}
  </div>;
});
