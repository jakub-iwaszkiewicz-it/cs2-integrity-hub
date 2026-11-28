'use client';

import React, { useState } from 'react';
import { UnifiedPlayerProfile } from '@/lib/types/player';
import { Navbar } from '@/components/Navbar';
import { SearchBar } from '@/components/SearchBar';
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
import { Shield, AlertCircle, Loader2 } from 'lucide-react';

export default function HomePage() {
  const [profile, setProfile] = useState<UnifiedPlayerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchProfile = async (query: string, force = false) => {
    setIsLoading(true);
    setError(null);
    if (!force) setProfile(null);
    if (force) setIsRefreshing(true);

    try {
      setLoadingStep('IDENTIFYING CANONICAL STEAMID64');
      await new Promise((r) => setTimeout(r, 120));

      setLoadingStep('DISPATCHING PARALLEL DATA PROVIDERS');
      const url = force
        ? `/api/v1/players/${encodeURIComponent(query)}/refresh`
        : `/api/v1/players/${encodeURIComponent(query)}`;

      const method = force ? 'POST' : 'GET';
      const res = await fetch(url, { method });

      setLoadingStep('NORMALIZING MULTI-SOURCE TELEMETRY');
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to retrieve unified player profile');
      }

      setLoadingStep('AGGREGATING CANONICAL METRICS & CONFIDENCE-GATED ANALYSIS');
      await new Promise((r) => setTimeout(r, 100));

      setProfile(data.profile);
      setLoadingStep('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown lookup failure');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = () => {
    if (profile) {
      fetchProfile(profile.steam_id, true);
    }
  };

  const handleFetchPlayerB = async (steamId: string): Promise<UnifiedPlayerProfile | null> => {
    try {
      const res = await fetch(`/api/v1/players/${encodeURIComponent(steamId)}`);
      const data = await res.json();
      return data.success ? data.profile : null;
    } catch {
      return null;
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col font-sans selection:bg-sky-500 selection:text-neutral-950">
      {/* Top Navbar */}
      <Navbar
        currentTab={activeTab}
        onSelectTab={setActiveTab}
        onRefresh={profile ? handleRefresh : undefined}
        isRefreshing={isRefreshing}
        availableSourcesCount={profile?.available_sources_count}
        totalSourcesCount={profile?.total_queried_sources_count}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8">
        {/* Hero Search Section */}
        <section className="space-y-4">
          <div className="text-center sm:text-left space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center justify-center sm:justify-start gap-2">
              <Shield className="w-6 h-6 text-sky-400" />
              <span>CS2 Player Integrity Hub</span>
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 max-w-2xl">
              Real-source player resolution, cross-provider metric normalization, rank-fit heuristics, smurf-pattern screening, and conservative integrity analysis.
            </p>
          </div>

          <p className="text-xs text-amber-300 border border-amber-900 rounded-lg p-3">Local research prototype. External provider queries are disabled by default. Scores are uncalibrated heuristics, not probabilities or evidence of cheating. See README for offline engine tests.</p>
          <SearchBar onSearch={(query) => fetchProfile(query, false)} isLoading={isLoading} />
        </section>

        {/* Loading Progress Feedback */}
        {isLoading && (
          <div className="p-6 bg-neutral-900/60 border border-neutral-800 rounded-xl flex flex-col items-center justify-center space-y-3 text-center">
            <Loader2 className="w-6 h-6 text-sky-400 animate-spin" />
            <div className="text-xs font-mono text-sky-400 uppercase tracking-wider font-semibold">
              {loadingStep || 'QUERYING DATA PROVIDERS...'}
            </div>
            <p className="text-xs text-neutral-400 max-w-md">
              Collecting player-specific data from configured providers, preserving raw values, then normalizing only compatible metrics.
            </p>
          </div>
        )}

        {/* Error Feedback */}
        {error && !isLoading && (
          <div className="p-5 bg-red-950/30 border border-red-800/80 rounded-xl flex items-start gap-3.5 text-xs text-red-200">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold text-red-300">Player Lookup Error</div>
              <div className="text-red-200/90 leading-relaxed">{error}</div>
              <p className="text-neutral-400 text-[11px] pt-1">
                Tip: Enter a valid SteamID64, Steam profile URL, Steam vanity URL, or FACEIT nickname/profile. Vanity and FACEIT nickname resolution require their respective server-side API keys.
              </p>
            </div>
          </div>
        )}

        {/* Active Profile Render */}
        {profile && !isLoading && (
          <div className="space-y-6 sm:space-y-8 animate-fadeIn">
            {/* Header Profile Identity */}
            <PlayerHeader profile={profile} />
            <LeetifyAttribution profile={profile} />

            {/* Executive KPI Cards */}
            <ExecutiveCards profile={profile} onSelectTab={setActiveTab} />

            {/* Sub-Views Routed by activeTab */}
            {activeTab === 'overview' && (
              <div className="space-y-8">
                {/* Metric Grid */}
                <MetricGrid metrics={profile.unified_metrics} />

                <ExternalSignalsSection signals={profile.external_signals} lineage={profile.source_lineage} />

                {/* Recent Matches */}
                <MatchesSection matches={profile.matches} />

                {/* History Progression */}
                <HistorySection snapshots={profile.history_snapshots} />
              </div>
            )}

            {activeTab === 'skill' && <SkillSection profile={profile} />}

            {activeTab === 'smurf' && <SmurfSection profile={profile} />}

            {activeTab === 'integrity' && <IntegritySection profile={profile} />}

            {activeTab === 'raw' && <RawSourcesTab profile={profile} />}

            {activeTab === 'compare' && (
              <CompareView
                playerA={profile}
                onSearchPlayerB={handleFetchPlayerB}
              />
            )}

            {activeTab === 'demo' && <DemoAnalysisView />}

            {activeTab === 'sources' && (
              <DataSourcesView
                statuses={profile.provider_statuses}
                onRefreshStatuses={handleRefresh}
                isLoading={isRefreshing}
              />
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-900 bg-neutral-950 py-6 px-4 sm:px-6 mt-12 text-xs font-mono text-neutral-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>CS2 Player Integrity Hub · Multi-Source Normalization Engine</span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span>Analysis: source-traceable heuristics</span>
            <span>·</span>
            <span>Zero Unverified Accusations Policy</span>
            <span>·</span>
            <span>Port 3000 Clean Monolith</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
