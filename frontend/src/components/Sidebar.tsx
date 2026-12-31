import React from 'react';
import {
  LayoutDashboard,
  GitCompare,
  Network,
  Scale,
  FileText,
} from 'lucide-react';

export type NavTab = 'overview' | 'changes' | 'rules' | 'report';

interface SidebarProps {
  currentTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  changesCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onTabChange,
  changesCount = 0,
}) => {
  const navItems = [
    { id: 'overview' as NavTab, label: 'Overview', icon: LayoutDashboard },
    { id: 'changes' as NavTab, label: 'Changes', icon: GitCompare, badge: changesCount > 0 ? changesCount : undefined },
    { id: 'rules' as NavTab, label: 'Rules', icon: Scale },
    { id: 'report' as NavTab, label: 'Report', icon: FileText },
  ];


  return (
    <aside className="app-sidebar w-[52px] sm:w-60 bg-white border-r border-[#E5E7EB] text-[#4B5563] flex flex-col justify-between shrink-0 select-none">
      {/* Brand & Product Identity */}
      <div>
        <div className="px-2 sm:px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-center sm:justify-start">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-[4px] bg-[#111827] flex items-center justify-center text-white">
              <Network size={15} />
            </div>
            <div className="hidden sm:block">
              <div className="font-semibold text-sm text-[#111827] tracking-tight flex items-center gap-1.5">
                <span>GraphGate</span>
                <span className="text-[11px] font-sans font-medium px-1.5 py-0.5 rounded-[4px] bg-[#F9FAFB] text-[#4B5563] border border-[#E5E7EB]">
                  CI
                </span>
              </div>
              <div className="text-xs text-[#6B7280]">Security checks for agent changes</div>
            </div>
          </div>
        </div>

        {/* Navigation items */}
        <nav className="p-1.5 sm:p-3 space-y-1">
          <div className="hidden sm:block px-3 py-1.5 text-xs font-sans font-medium text-[#6B7280]">
            Workspace
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                aria-label={item.label}
                title={item.label}
                className={`w-full flex items-center justify-center sm:justify-between px-1.5 sm:px-3 py-2 rounded-[4px] text-sm transition-colors text-left cursor-pointer ${
                  isActive
                    ? 'bg-[#F3F4F6] text-[#111827] font-medium'
                    : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F9FAFB]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon size={16} className={isActive ? 'text-[#111827]' : 'text-[#6B7280]'} />
                  <span className="hidden sm:inline">{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className="hidden sm:inline px-1 text-xs font-sans tabular-nums text-[#6B7280]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="h-2" />
    </aside>
  );
};
