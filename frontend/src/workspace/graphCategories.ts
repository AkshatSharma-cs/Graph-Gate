import { Bot, Box, KeyRound, Layers3, Tag, Terminal, Waypoints } from 'lucide-react';

export const workspaceCategories = {
  Agent: { label: 'Agent', color: 'blue', Icon: Bot },
  Tool: { label: 'Tool', color: 'violet', Icon: Terminal },
  Identity: { label: 'Identity', color: 'amber', Icon: KeyRound },
  Resource: { label: 'Resource', color: 'teal', Icon: Box },
  Destination: { label: 'Destination', color: 'orange', Icon: Waypoints },
  AgentContext: { label: 'Context', color: 'slate', Icon: Layers3 },
  DataClass: { label: 'Classification', color: 'indigo', Icon: Tag },
};
