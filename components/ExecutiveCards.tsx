'use client';

import React from 'react';
import { UnifiedPlayerProfile } from '@/lib/types/player';
import { Target, TrendingUp, UserCheck, ShieldCheck, Database, ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface ExecutiveCardsProps {
  profile: UnifiedPlayerProfile;
  onSelectTab: (tab: string) => void;
}

export const ExecutiveCards: React.FC<ExecutiveCardsProps> = ({ profile, onSelectTab }) => {
  const { skill_report, rank_prediction, smurf_report, integrity_report } = profile;
  const skillReady = skill_report.analysis_status !== 'INSUFFICIENT_DATA' && skill_report.heuristic_skill_index !== null;
  const rankReady = rank_prediction.analysis_status !== 'INSUFFICIENT_DATA';
  const smurfReady = smurf_report.analysis_status !== 'INSUFFICIENT_DATA';
  const integrityReady = integrity_report.analysis_status !== 'INSUFFICIENT_DATA';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5 w-full">
      <button onClick={() => onSelectTab('skill')} className="p-4 bg-neutral-900/60 hover:bg-neutral-900/90 border border-neutral-800 hover:border-neutral-700 rounded-xl text-left transition-all group flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2 text-neutral-400 text-xs font-mono">
          <span className="uppercase tracking-wider">Skill Index</span>
          <Target className="w-4 h-4 text-sky-400 shrink-0 group-hover:scale-110 transition-transform" />
        </div>
        <div className="my-2">
          {skillReady ? (
            <>
              <div className="flex flex-wrap items-baseline gap-2" data-testid="skill-index-value">
                <span className="text-3xl font-bold font-mono tabular-nums text-white">{skill_report.heuristic_skill_index}</span>
                <span className="text-xs font-mono text-neutral-400">/ 100</span>
              </div>
              <div className="text-xs font-mono text-sky-400 mt-0.5">Heuristic, not a percentile</div>
            </>
          ) : (
            <>
              <div className="text-3xl font-bold font-mono text-neutral-300">N/A</div>
              <div className="text-xs font-mono text-amber-400 mt-0.5">Insufficient observed metrics</div>
            </>
          )}
        </div>
        <div className="pt-2 border-t border-neutral-800/80 text-xs text-neutral-400 flex flex-wrap items-center justify-between gap-2">
          <span>{skill_report.classification}</span>
          <span className="font-mono text-neutral-400">{skillReady ? `${(skill_report.confidence * 100).toFixed(0)}/100 quality` : 'no estimate'}</span>
        </div>
      </button>

      <button onClick={() => onSelectTab('skill')} className="p-4 bg-neutral-900/60 hover:bg-neutral-900/90 border border-neutral-800 hover:border-neutral-700 rounded-xl text-left transition-all group flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2 text-neutral-400 text-xs font-mono">
          <span className="uppercase tracking-wider">Heuristic Premier</span>
          <TrendingUp className="w-4 h-4 text-purple-400 shrink-0 group-hover:scale-110 transition-transform" />
        </div>
        <div className="my-2">
          {rankReady ? (
            <>
              <div className="text-2xl font-bold font-mono tabular-nums text-purple-300">{rank_prediction.expected_premier?.toLocaleString() ?? 'N/A'}</div>
              <div className="text-xs font-mono mt-0.5 flex items-center gap-1">
                {rank_prediction.premier_delta !== null ? (
                  rank_prediction.premier_delta >= 0 ? (
                    <span className="text-emerald-400 flex items-center"><ArrowUpRight className="w-3.5 h-3.5" /><span>+{rank_prediction.premier_delta.toLocaleString()} delta</span></span>
                  ) : (
                    <span className="text-amber-400 flex items-center"><ArrowDownRight className="w-3.5 h-3.5" /><span>{rank_prediction.premier_delta.toLocaleString()} delta</span></span>
                  )
                ) : <span className="text-neutral-400">No current Premier comparison</span>}
              </div>
            </>
          ) : (
            <>
              <div className="text-3xl font-bold font-mono text-neutral-300">N/A</div>
              <div className="text-xs font-mono text-amber-400 mt-0.5">Need more performance data</div>
            </>
          )}
        </div>
        <div className="pt-2 border-t border-neutral-800/80 text-xs text-neutral-400 flex flex-wrap items-center justify-between gap-2">
          <span>{rankReady ? `Exp. ELO: ${rank_prediction.expected_faceit_elo}` : 'Heuristic withheld'}</span>
          <span className="font-mono text-neutral-400">{rankReady ? `${(rank_prediction.confidence * 100).toFixed(0)}/100 quality` : 'no estimate'}</span>
        </div>
      </button>

      <button onClick={() => onSelectTab('smurf')} className="p-4 bg-neutral-900/60 hover:bg-neutral-900/90 border border-neutral-800 hover:border-neutral-700 rounded-xl text-left transition-all group flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2 text-neutral-400 text-xs font-mono">
          <span className="uppercase tracking-wider">Alternate-account pattern</span>
          <UserCheck className="w-4 h-4 text-amber-400 shrink-0 group-hover:scale-110 transition-transform" />
        </div>
        <div className="my-2">
          {smurfReady ? (
            <>
              <div className="flex flex-wrap items-baseline gap-2"><span className="text-3xl font-bold font-mono tabular-nums text-white">{smurf_report.alternate_account_pattern_score}/100</span><span className="text-xs font-mono text-neutral-400">{smurf_report.classification}</span></div>
              <div className="text-xs font-mono text-neutral-400 break-words mt-0.5">{smurf_report.hypothesis}</div>
            </>
          ) : (
            <>
              <div className="text-3xl font-bold font-mono text-neutral-300">N/A</div>
              <div className="text-xs font-mono text-amber-400 mt-0.5">Insufficient rank/context data</div>
            </>
          )}
        </div>
        <div className="pt-2 border-t border-neutral-800/80 text-xs text-neutral-400 flex flex-wrap items-center justify-between gap-2">
          <span>{smurf_report.cs2_hours !== null ? `${smurf_report.cs2_hours} hrs` : 'Hours unavailable'}</span>
          <span className="font-mono text-neutral-400">{smurfReady ? `${(smurf_report.confidence * 100).toFixed(0)}/100 quality` : 'no estimate'}</span>
        </div>
      </button>

      <button onClick={() => onSelectTab('integrity')} className="p-4 bg-neutral-900/60 hover:bg-neutral-900/90 border border-neutral-800 hover:border-neutral-700 rounded-xl text-left transition-all group flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2 text-neutral-400 text-xs font-mono">
          <span className="uppercase tracking-wider">Integrity Anomaly</span>
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 group-hover:scale-110 transition-transform" />
        </div>
        <div className="my-2">
          {integrityReady ? (
            <>
              <div className="flex flex-wrap items-baseline gap-2"><span className="text-3xl font-bold font-mono tabular-nums text-white">{integrity_report.anomaly_score}/100</span><span className="text-xs font-mono text-neutral-400">{integrity_report.classification}</span></div>
              <div className="text-xs font-mono text-neutral-400 mt-0.5">{integrity_report.vac_banned ? (profile.is_demo_mode ? 'Simulated VAC record' : 'Official VAC record present') : 'Conservative statistical screen'}</div>
            </>
          ) : (
            <>
              <div className="text-3xl font-bold font-mono text-neutral-300">N/A</div>
              <div className="text-xs font-mono text-amber-400 mt-0.5">Need more qualifying telemetry</div>
            </>
          )}
        </div>
        <div className="pt-2 border-t border-neutral-800/80 text-xs text-neutral-400 flex flex-wrap items-center justify-between gap-2">
          <span>{integrity_report.demo_coverage_rounds > 0 ? `${integrity_report.demo_coverage_rounds} demo rounds` : 'No DEM evidence'}</span>
          <span className="font-mono text-neutral-400">{integrityReady ? `${(integrity_report.confidence * 100).toFixed(0)}/100 quality` : 'no estimate'}</span>
        </div>
      </button>

      <button onClick={() => onSelectTab('sources')} className="p-4 bg-neutral-900/60 hover:bg-neutral-900/90 border border-neutral-800 hover:border-neutral-700 rounded-xl text-left transition-all group flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2 text-neutral-400 text-xs font-mono">
          <span className="uppercase tracking-wider">Observed Coverage</span>
          <Database className="w-4 h-4 text-sky-400 shrink-0 group-hover:scale-110 transition-transform" />
        </div>
        <div className="my-2">
          <div className="flex flex-wrap items-baseline gap-2"><span className="text-3xl font-bold font-mono tabular-nums text-white">{profile.data_coverage_percentage}%</span><span className="text-xs font-mono text-neutral-400">Metrics</span></div>
          <div className="text-xs font-mono text-sky-400 mt-0.5">{profile.observed_metric_count} / {profile.supported_metric_count} Metrics Populated</div>
        </div>
        <div className="pt-2 border-t border-neutral-800/80 text-xs text-neutral-400 flex flex-wrap items-center justify-between gap-2">
          <span>{profile.is_demo_mode ? `${profile.available_sources_count} synthetic sources · 0 network queries` : `${profile.available_sources_count} of ${profile.total_queried_sources_count} providers returned player data`}</span>
          <span className="text-sky-400 group-hover:underline">Inspect</span>
        </div>
      </button>
    </div>
  );
};
