'use client';

import type { UnifiedPlayerProfile } from '@/lib/types/player';
import { PlayerHeader } from '@/components/PlayerHeader';
import { ExecutiveCards } from '@/components/ExecutiveCards';
import { MetricGrid } from '@/components/MetricGrid';
import { SkillSection } from '@/components/SkillSection';
import { SmurfSection } from '@/components/SmurfSection';
import { IntegritySection } from '@/components/IntegritySection';
import { RawSourcesTab } from '@/components/RawSourcesTab';
import { MatchesSection } from '@/components/MatchesSection';
import { HistorySection } from '@/components/HistorySection';
import { CompareView } from '@/components/CompareView';
import { DemoAnalysisView } from '@/components/DemoAnalysisView';
import { DataSourcesView } from '@/components/DataSourcesView';
import { LeetifyAttribution } from '@/components/LeetifyAttribution';
import { ExternalSignalsSection } from '@/components/ExternalSignalsSection';

interface DashboardProps {
  profile: UnifiedPlayerProfile;
  activeTab: string;
  onSelectTab: (tab: string) => void;
  onSearchPlayerB: (id: string) => Promise<UnifiedPlayerProfile | null>;
  onRefresh: () => void;
  isRefreshing?: boolean;
  scenarioOptions?: readonly {id:string; nickname:string}[];
}

export function ProfileDashboard({profile,activeTab,onSelectTab:setActiveTab,onSearchPlayerB,onRefresh,isRefreshing,scenarioOptions}: DashboardProps) {
  return (<>
        {/* Active Profile Render */}
        {(
          <div className="space-y-6 sm:space-y-8 animate-fadeIn">
            {/* Header Profile Identity */}
            <PlayerHeader profile={profile} />
            {!profile.is_demo_mode && <LeetifyAttribution profile={profile} />}

            {/* Executive KPI Cards */}
            <ExecutiveCards profile={profile} onSelectTab={setActiveTab} />

            {/* Sub-Views Routed by activeTab */}
            {activeTab === 'overview' && (
              <div className="space-y-8">
                {/* Metric Grid */}
                <MetricGrid metrics={profile.unified_metrics} />

                <ExternalSignalsSection signals={profile.external_signals} lineage={profile.source_lineage} />

                {/* Recent Matches */}
                {profile.is_demo_mode && !profile.matches.length ? <p className="p-4 border border-neutral-800 rounded-lg text-xs text-neutral-400">Synthetic match history is not included in this revision.</p> : <MatchesSection matches={profile.matches} />}

                {/* History Progression */}
                {profile.is_demo_mode && !profile.history_snapshots.length ? <p className="p-4 border border-neutral-800 rounded-lg text-xs text-neutral-400">Synthetic historical snapshots are not included in this revision.</p> : <HistorySection snapshots={profile.history_snapshots} />}
              </div>
            )}

            {activeTab === 'skill' && <SkillSection profile={profile} />}

            {activeTab === 'smurf' && <SmurfSection profile={profile} />}

            {activeTab === 'integrity' && <IntegritySection profile={profile} />}

            {activeTab === 'raw' && <RawSourcesTab profile={profile} />}

            {activeTab === 'compare' && (
              <CompareView
                playerA={profile}
                onSearchPlayerB={onSearchPlayerB}
                scenarioOptions={scenarioOptions}
              />
            )}

            {activeTab === 'demo' && <DemoAnalysisView />}

            {activeTab === 'sources' && (
              <DataSourcesView
                statuses={profile.provider_statuses}
                onRefreshStatuses={onRefresh}
                synthetic={profile.is_demo_mode}
                isLoading={isRefreshing ?? false}
              />
            )}
          </div>
        )}
  </>);
}
