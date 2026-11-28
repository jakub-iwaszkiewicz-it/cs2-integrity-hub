'use client';

import React from 'react';
import { Shield, RefreshCw, Database } from 'lucide-react';

interface NavbarProps {
  currentTab: string;
  synthetic?: boolean;
  onSelectTab: (tab: string) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  availableSourcesCount?: number;
  totalSourcesCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  synthetic = false,
  onSelectTab,
  onRefresh,
  isRefreshing = false,
  availableSourcesCount = 0,
  totalSourcesCount = 0,
}) => {
  const navItems = [
    { id: 'overview', label: 'Overview' },
    { id: 'skill', label: 'Skill Engine' },
    { id: 'smurf', label: 'Smurf Analysis' },
    { id: 'integrity', label: 'Integrity' },
    { id: 'raw', label: 'Raw Sources' },
    { id: 'compare', label: 'Compare' },
    { id: 'demo', label: 'Demo Analyzer' },
    { id: 'sources', label: 'Data Sources' },
  ];

  if (synthetic) navItems.push({ id: 'lab', label: 'Data Quality Lab' });

  return (
    <header className="sticky top-0 z-40 w-full border-b border-neutral-800/80 bg-neutral-950/90 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 min-h-14 flex flex-wrap items-center justify-between gap-2 py-2">
        {/* Zone 1: Single text element wordmark */}
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-sky-400 shrink-0" />
          <button
            onClick={() => onSelectTab('overview')}
            className="text-base font-bold tracking-tight text-neutral-100 hover:text-white transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-sky-400"
          >
            CS2 Integrity Hub
          </button>
        </div>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav aria-label="Dashboard navigation" className="hidden xl:flex items-center gap-3 text-xs font-medium text-neutral-400">
          {navItems.map((item) => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                aria-current={currentTab === item.id ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-1 focus-visible:ring-sky-400 ${
                  isActive
                    ? 'text-sky-400 border-b-2 border-sky-400 py-4 font-semibold'
                    : 'hover:text-neutral-200 py-4'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1-2 primary actions */}
        <div className="flex items-center gap-3">
          {/* Data Sources indicator */}
          <button
            onClick={() => onSelectTab('sources')}
            className="hidden sm:flex items-center gap-1.5 text-xs font-mono text-neutral-400 hover:text-neutral-200 transition-colors px-2 py-1 rounded border border-neutral-800 hover:border-neutral-700 bg-neutral-900/60"
            title="Inspect active data providers and health"
          >
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {availableSourcesCount > 0 ? (synthetic ? `${availableSourcesCount} ${availableSourcesCount === 1 ? 'Fixture' : 'Fixtures'}` : `${availableSourcesCount}/${totalSourcesCount} Feeds`) : 'Sources'}
            </span>
          </button>

          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-200 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700/80 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap focus:outline-none focus-visible:ring-1 focus-visible:ring-sky-400"
              title={synthetic ? "Reset synthetic profile" : "Force re-query of all upstream providers"}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-sky-400' : ''}`} />
              <span>{isRefreshing ? 'Querying...' : (synthetic ? 'Reset Profile' : 'Live Refresh')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile sub-nav scroll bar */}
      <div className="xl:hidden flex items-center gap-4 px-4 py-2 border-t border-neutral-900 overflow-x-auto text-xs text-neutral-400 no-scrollbar">
        {navItems.map((item) => (
          <button
            key={`mob-${item.id}`}
            aria-current={currentTab === item.id ? 'page' : undefined}
            onClick={() => onSelectTab(item.id)}
            className={`whitespace-nowrap py-2 px-1 transition-colors ${
              currentTab === item.id ? 'text-sky-400 font-semibold' : 'hover:text-neutral-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
};
