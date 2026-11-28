'use client';

import React from 'react';
import { MatchSummary } from '@/lib/types/player';

interface MatchesSectionProps {
  matches: MatchSummary[];
  synthetic?: boolean;
  onSelectMatchPlayer?: (steamId: string) => void;
}

function formatNumber(value: number | null, digits = 0): string {
  return value === null ? 'N/A' : value.toFixed(digits);
}

export const MatchesSection: React.FC<MatchesSectionProps> = ({ matches, synthetic = false }) => {
  return (
    <div className="w-full space-y-4">
      <div className="border-b border-neutral-800 pb-3 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-white tracking-tight">{synthetic ? 'Synthetic Match History' : 'Recent Provider Matches'}</h2>
          <p className="text-xs text-neutral-400 mt-0.5">{synthetic ? 'Illustrative fictional rows, separate from the aggregate sample. Missing fields remain N/A.' : 'Only matches actually returned by integrated providers are shown. Missing fields remain N/A.'}</p>
        </div>
        <span className="text-xs font-mono text-neutral-400">{matches.length} {synthetic ? 'fictional' : 'observed'}</span>
      </div>

      {matches.length === 0 ? (
        <div className="p-6 bg-neutral-900/40 border border-dashed border-neutral-800 rounded-xl text-center text-xs text-neutral-500 font-mono">
          {synthetic ? 'No fictional match rows for this scenario.' : 'No real match-level rows were returned by the active providers for this player.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono border border-neutral-800 rounded-xl overflow-hidden">
            <thead className="bg-neutral-950 text-neutral-400 text-[11px] border-b border-neutral-800">
              <tr>
                <th className="p-3">Source / Result / Map</th>
                <th className="p-3">Score</th>
                <th className="p-3">K / D / A</th>
                <th className="p-3">K/D</th>
                <th className="p-3">ADR</th>
                <th className="p-3">KAST</th>
                <th className="p-3">HS %</th>
                <th className="p-3">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-850">
              {matches.map((m) => {
                const resultClass = m.result === 'WIN'
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-900'
                  : m.result === 'LOSS'
                    ? 'bg-red-950 text-red-400 border border-red-900'
                    : 'bg-neutral-900 text-neutral-400 border border-neutral-800';
                return (
                  <tr key={`${m.source}:${m.match_id}`} className="hover:bg-neutral-900/40">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] uppercase text-neutral-500">{m.source}</span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${resultClass}`}>{m.result}</span>
                        <span className="font-sans font-medium text-white">{m.map}</span>
                      </div>
                      {synthetic && <div className="text-[10px] text-neutral-400 mt-1">{m.played_at.slice(0,10)} UTC</div>}
                    </td>
                    <td className="p-3 text-neutral-300 font-bold">{m.score}</td>
                    <td className="p-3 text-neutral-300">{m.kills ?? 'N/A'} / {m.deaths ?? 'N/A'} / {m.assists ?? 'N/A'}</td>
                    <td className="p-3 text-neutral-300">{formatNumber(m.kd_ratio, 2)}</td>
                    <td className="p-3 text-sky-400 font-bold">{formatNumber(m.adr, 1)}</td>
                    <td className="p-3 text-neutral-300">{m.kast === null ? 'N/A' : `${m.kast.toFixed(1)}%`}</td>
                    <td className="p-3 text-neutral-300">{m.hs_percentage === null ? 'N/A' : `${m.hs_percentage.toFixed(1)}%`}</td>
                    <td className="p-3 text-purple-300 font-bold">{formatNumber(m.rating, 2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
