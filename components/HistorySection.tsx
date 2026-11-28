'use client';

import React from 'react';
import { PlayerSnapshot } from '@/lib/types/player';
import { History } from 'lucide-react';

interface HistorySectionProps {
  snapshots: PlayerSnapshot[];
  synthetic?: boolean;
}

const value = (input: number | null, suffix = '') => input === null ? 'N/A' : `${input}${suffix}`;

export const HistorySection: React.FC<HistorySectionProps> = ({ snapshots, synthetic = false }) => {
  return (
    <div className="w-full space-y-4">
      <div className="border-b border-neutral-800 pb-3 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
            <History className="w-4 h-4 text-sky-400" />
            <span>{synthetic ? 'Synthetic Progression Snapshots' : 'Historical Progression Snapshots'}</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">{synthetic ? 'Fictional historical inputs processed by the same heuristic engines. These are not collected observations.' : 'History appears only after real snapshots have been persisted over time. The app never synthesizes historical progression.'}</p>
        </div>
        <span className="text-xs font-mono text-neutral-400">{snapshots.length} {synthetic ? 'fictional' : 'saved'}</span>
      </div>

      {snapshots.length === 0 ? (
        <div className="p-6 bg-neutral-900/40 border border-dashed border-neutral-800 rounded-xl text-center text-xs text-neutral-500 font-mono">
          {synthetic ? 'No fictional snapshots for this scenario.' : 'No stored historical snapshots yet. Refreshes in this stateless build do not pretend to be historical observations.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono border border-neutral-800 rounded-xl overflow-hidden">
            <thead className="bg-neutral-950 text-neutral-400 text-[11px] border-b border-neutral-800">
              <tr>
                <th className="p-3">Captured At</th><th className="p-3">Premier</th><th className="p-3">FACEIT ELO</th><th className="p-3">Skill</th><th className="p-3">Aim</th><th className="p-3">ADR</th><th className="p-3">K/D</th><th className="p-3">Pattern index</th><th className="p-3">Anomaly</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-850">
              {snapshots.map((s) => (
                <tr key={s.snapshot_id} className="hover:bg-neutral-900/40">
                  <td className="p-3 text-neutral-400">{synthetic ? s.captured_at.slice(0,10) + ' UTC' : new Date(s.captured_at).toLocaleString()}</td>
                  <td className="p-3 font-bold text-purple-300">{s.premier_rating?.toLocaleString() ?? 'N/A'}</td>
                  <td className="p-3 font-bold text-amber-300">{value(s.faceit_elo)}</td>
                  <td className="p-3 font-bold text-white">{value(s.skill_score)}</td>
                  <td className="p-3 text-sky-400 font-bold">{value(s.aim_score)}</td>
                  <td className="p-3 text-neutral-200">{value(s.adr)}</td>
                  <td className="p-3 text-neutral-200">{value(s.kd_ratio)}</td>
                  <td className="p-3 text-neutral-300">{value(s.smurf_probability, '/100')}</td>
                  <td className="p-3 text-neutral-300">{value(s.integrity_anomaly, '/100')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
