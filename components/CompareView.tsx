'use client';

import React, { useState } from 'react';
import { CanonicalMetricId, UnifiedPlayerProfile } from '@/lib/types/player';
import { RadarChart } from './RadarChart';
import { Users, Loader2, Info } from 'lucide-react';

interface CompareViewProps {
  playerA: UnifiedPlayerProfile;
  scenarioOptions?: readonly {id:string; nickname:string}[];
  onSearchPlayerB: (id: string) => Promise<UnifiedPlayerProfile | null>;
}

function metricValue(profile: UnifiedPlayerProfile, id: CanonicalMetricId): number | null {
  const metric = profile.unified_metrics[id];
  return metric && metric.source_count > 0 ? metric.value : null;
}

function display(value: number | null, digits = 1, suffix = ''): string {
  return value === null ? 'N/A' : `${value.toFixed(digits)}${suffix}`;
}

export const CompareView: React.FC<CompareViewProps> = ({ playerA, onSearchPlayerB, scenarioOptions }) => {
  const [playerBId, setPlayerBId] = useState('');
  const [playerB, setPlayerB] = useState<UnifiedPlayerProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCompare = async () => {
    if (!playerBId.trim()) return;
    setLoading(true);
    setError(null);
    setPlayerB(null);
    try {
      const pB = await onSearchPlayerB(playerBId.trim());
      if (pB) setPlayerB(pB);
      else setError('Player B could not be resolved.');
    } catch {
      setError('Player B could not be resolved.');
    } finally {
      setLoading(false);
    }
  };

  const skillAReady = playerA.skill_report.analysis_status !== 'INSUFFICIENT_DATA';
  const skillBReady = playerB?.skill_report.analysis_status !== 'INSUFFICIENT_DATA';
  const radarData = playerB && skillAReady && skillBReady
    ? [
        { label: 'Mechanics', value: playerA.skill_report.mechanics_score, secondaryValue: playerB.skill_report.mechanics_score },
        { label: 'Combat', value: playerA.skill_report.combat_score, secondaryValue: playerB.skill_report.combat_score },
        { label: 'Game Sense', value: playerA.skill_report.game_sense_score, secondaryValue: playerB.skill_report.game_sense_score },
        { label: 'Utility', value: playerA.skill_report.utility_score, secondaryValue: playerB.skill_report.utility_score },
        { label: 'Consistency', value: playerA.skill_report.consistency_score, secondaryValue: playerB.skill_report.consistency_score },
      ]
    : [];

  const comparisonMetrics = playerB ? [
    { label: 'Premier Rating', a: playerA.premier_rating, b: playerB.premier_rating, aText: playerA.premier_rating?.toLocaleString() ?? 'N/A', bText: playerB.premier_rating?.toLocaleString() ?? 'N/A' },
    { label: 'FACEIT ELO', a: playerA.faceit_elo, b: playerB.faceit_elo, aText: playerA.faceit_elo?.toLocaleString() ?? 'N/A', bText: playerB.faceit_elo?.toLocaleString() ?? 'N/A' },
    { label: 'Heuristic Skill Index', a: skillAReady ? playerA.skill_report.heuristic_skill_index : null, b: skillBReady ? playerB.skill_report.heuristic_skill_index : null, aText: skillAReady ? display(playerA.skill_report.heuristic_skill_index,0) : 'N/A', bText: skillBReady ? display(playerB.skill_report.heuristic_skill_index,0) : 'N/A' },
    { label: 'Aim Score', a: metricValue(playerA, 'aim_score'), b: metricValue(playerB, 'aim_score'), aText: display(metricValue(playerA, 'aim_score')), bText: display(metricValue(playerB, 'aim_score')) },
    { label: 'ADR', a: metricValue(playerA, 'adr'), b: metricValue(playerB, 'adr'), aText: display(metricValue(playerA, 'adr')), bText: display(metricValue(playerB, 'adr')) },
    { label: 'K/D Ratio', a: metricValue(playerA, 'kd_ratio'), b: metricValue(playerB, 'kd_ratio'), aText: display(metricValue(playerA, 'kd_ratio'), 2), bText: display(metricValue(playerB, 'kd_ratio'), 2) },
    { label: 'KAST', a: metricValue(playerA, 'kast_percentage'), b: metricValue(playerB, 'kast_percentage'), aText: display(metricValue(playerA, 'kast_percentage'), 1, '%'), bText: display(metricValue(playerB, 'kast_percentage'), 1, '%') },
    { label: 'Time to Damage', a: metricValue(playerA, 'time_to_damage_ms'), b: metricValue(playerB, 'time_to_damage_ms'), aText: display(metricValue(playerA, 'time_to_damage_ms'), 0, 'ms'), bText: display(metricValue(playerB, 'time_to_damage_ms'), 0, 'ms'), lowerBetter: true },
    { label: 'Reaction Time', a: metricValue(playerA, 'reaction_time_ms'), b: metricValue(playerB, 'reaction_time_ms'), aText: display(metricValue(playerA, 'reaction_time_ms'), 0, 'ms'), bText: display(metricValue(playerB, 'reaction_time_ms'), 0, 'ms'), lowerBetter: true },
    { label: 'Crosshair / Preaim', a: metricValue(playerA, 'crosshair_placement'), b: metricValue(playerB, 'crosshair_placement'), aText: display(metricValue(playerA, 'crosshair_placement'), 2, '°'), bText: display(metricValue(playerB, 'crosshair_placement'), 2, '°'), lowerBetter: true },
    { label: 'Counter-Strafing', a: metricValue(playerA, 'counter_strafing'), b: metricValue(playerB, 'counter_strafing'), aText: display(metricValue(playerA, 'counter_strafing'), 1, '%'), bText: display(metricValue(playerB, 'counter_strafing'), 1, '%') },
  ] : [];

  return (
    <div className="w-full space-y-6">
      <div className="border-b border-neutral-800 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2"><Users className="w-4 h-4 text-sky-400" /><span>Head-to-Head Comparison</span></h2>
          <p className="text-xs text-neutral-400 mt-0.5">Compares only observed values. Missing data is never converted to zero.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {scenarioOptions ? <select aria-label="Second synthetic profile" value={playerBId} onChange={e=>{setPlayerBId(e.target.value);setPlayerB(null)}} disabled={loading} className="h-9 bg-neutral-900 border border-neutral-800 rounded-lg px-2 text-xs"><option value="">Select scenario</option>{scenarioOptions.filter(s=>s.id!==playerA.canonical_id).map(s=><option key={s.id} value={s.id}>{s.nickname}</option>)}</select> : <input aria-label="Second player identifier" type="text" value={playerBId} onChange={(e) => setPlayerBId(e.target.value)} placeholder="Player B SteamID64 / URL" className="min-w-0 max-w-full h-9 px-3 bg-neutral-900 border border-neutral-800 rounded-lg text-xs font-mono text-white placeholder:text-neutral-400 focus:outline-none focus:border-sky-500" />}
          <button onClick={handleCompare} disabled={loading || !playerBId.trim()} className="px-3.5 h-9 bg-sky-500 hover:bg-sky-400 text-neutral-950 font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50">
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>Compare</span>}
          </button>
        </div>
      </div>

      {error && <div role="alert" className="p-3 border border-red-900/50 bg-red-950/20 rounded-lg text-xs text-red-300">{error}</div>}

      {!playerB ? (
        <div className="p-10 bg-neutral-900/40 border border-dashed border-neutral-800 rounded-xl text-center space-y-2">
          <Users className="w-8 h-8 text-neutral-400 mx-auto" />
          <div className="text-sm font-semibold text-white">{scenarioOptions ? 'Select a second fictional profile' : 'Enter any second player'}</div>
          <p className="text-xs text-neutral-400">{scenarioOptions ? 'Both profiles use the same offline analytical engines.' : 'The same SteamID resolver and provider pipeline will build Player B independently.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 min-w-0 p-5 bg-neutral-900/60 border border-neutral-800 rounded-xl flex flex-col items-center gap-4">
            <div className="w-full flex items-center justify-between text-xs font-mono text-neutral-400 mb-2"><span className="text-sky-400 font-semibold">{playerA.nickname}</span><span>VS</span><span className="text-amber-400 font-semibold">{playerB.nickname}</span></div>
            {radarData.length >= 3 && radarData.every(d=>d.value !== null && d.secondaryValue !== null) ? (
              <RadarChart data={radarData.map(d=>({...d,value:d.value!,secondaryValue:d.secondaryValue!}))} size={440} primaryLabel={playerA.nickname} secondaryLabel={playerB.nickname} />
            ) : (
              <div className="py-20 px-4 text-center text-xs text-neutral-400 flex flex-col items-center gap-2"><Info className="w-5 h-5" /><span>Radar withheld because at least one player lacks enough observed metrics for the skill heuristic.</span></div>
            )}
            <div className="w-full text-center text-[11px] font-mono text-neutral-400 pt-3 border-t border-neutral-800">Observed source coverage: {playerA.data_coverage_percentage}% vs {playerB.data_coverage_percentage}%</div>
          </div>

          <div className="lg:col-span-7 min-w-0 p-5 bg-neutral-900/60 border border-neutral-800 rounded-xl space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-neutral-400 pb-2 border-b border-neutral-800"><span className="uppercase tracking-wider">Metrics</span><span>Source-aware values</span></div>
            <div role="table" aria-label="Profile metric comparison" className="space-y-2">
              <div role="row" className="grid grid-cols-3 gap-3 px-3 text-xs font-semibold text-neutral-300"><span role="columnheader">Metric</span><span role="columnheader" className="text-right text-sky-300 break-words">{playerA.nickname}</span><span role="columnheader" className="text-right text-amber-300 break-words">{playerB.nickname}</span></div>
              {comparisonMetrics.map((row) => {
                const comparable = row.a !== null && row.b !== null;
                const aWins = comparable && (row.lowerBetter ? row.a! < row.b! : row.a! > row.b!);
                const bWins = comparable && (row.lowerBetter ? row.b! < row.a! : row.b! > row.a!);
                return (
                  <div role="row" key={row.label} className="p-2.5 bg-neutral-950/80 border border-neutral-800 rounded-lg grid grid-cols-3 items-center text-xs font-mono gap-3">
                    <span role="rowheader" className="text-neutral-300 font-sans font-medium">{row.label}</span>
                    <span role="cell" className={`text-right ${aWins ? 'text-sky-400 font-bold' : 'text-neutral-300'}`}>{row.aText}</span>
                    <span role="cell" className={`text-right ${bWins ? 'text-amber-400 font-bold' : 'text-neutral-300'}`}>{row.bText}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
