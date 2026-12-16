import React from 'react';
import {
  LayoutDashboard,
  GitCompare,
  Network,
  ShieldAlert,
  Scale,
  FileText,
  Database,
} from 'lucide-react';
import { EngineStatus } from '../types';

export type NavTab = 'overview' | 'compare' | 'findings' | 'policies' | 'report';

interface SidebarProps {
  currentTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  engineStatus: EngineStatus | null;
  violationsCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onTabChange,
  engineStatus,
  violationsCount,
}) => {
  const navItems = [
    { id: 'overview' as NavTab, label: 'Overview', icon: LayoutDashboard },
    { id: 'compare' as NavTab, label: 'Compare', icon: GitCompare },
    {
      id: 'findings' as NavTab,
      label: 'Findings',
      icon: ShieldAlert,
      badge: violationsCount > 0 ? violationsCount : undefined,
    },
    { id: 'policies' as NavTab, label: 'Policies', icon: Scale },
    { id: 'report' as NavTab, label: 'Reports', icon: FileText },
  ];

  const isFalkorConnected = engineStatus?.falkordb_connected ?? false;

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
              <div className="text-xs text-[#6B7280]">Agent security check</div>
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
                  <span className="hidden sm:inline px-1.5 py-0.5 text-xs font-sans tabular-nums rounded-[4px] bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Quiet system detail */}
      <div className="px-2 sm:px-4 py-3 border-t border-[#E5E7EB] text-xs text-[#6B7280] flex items-center justify-center sm:justify-start gap-2">
        <Database size={13} />
        <span className="hidden sm:inline">Engine: {isFalkorConnected ? 'FalkorDB' : 'in-memory'}</span>
      </div>
    </aside>
  );
};
