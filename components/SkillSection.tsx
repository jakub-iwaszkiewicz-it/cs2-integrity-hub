'use client';

import React from 'react';
import { UnifiedPlayerProfile } from '@/lib/types/player';
import { RadarChart } from './RadarChart';
import { Target, CheckCircle2, XCircle, ArrowUpRight, ArrowDownRight, Info } from 'lucide-react';

interface SkillSectionProps {
  profile: UnifiedPlayerProfile;
}

export const SkillSection: React.FC<SkillSectionProps> = ({ profile }) => {
  const { skill_report, rank_prediction } = profile;
  const skillReady = skill_report.analysis_status !== 'INSUFFICIENT_DATA';
  const rankReady = rank_prediction.analysis_status !== 'INSUFFICIENT_DATA';

  if (!skillReady) {
    return (
      <div className="w-full space-y-6">
        <div className="border-b border-neutral-800 pb-3">
          <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
            <Target className="w-4 h-4 text-sky-400" />
            <span>Skill & Competitive Rank Fit</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">{profile.is_demo_mode ? 'Heuristic analysis of fictional observations requires sufficient data.' : 'Heuristic analysis runs only when enough real provider metrics are available.'}</p>
        </div>
        <div className="p-6 bg-neutral-900/60 border border-amber-900/40 rounded-xl flex items-start gap-3">
          <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="text-sm font-semibold text-neutral-100">Insufficient observed performance data</div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              {profile.is_demo_mode ? 'This fictional scenario has insufficient observations. Missing inputs remain missing. Inspect RAW SOURCES for the available fixtures.' : 'The app deliberately withheld the Skill Index and expected-rank estimate instead of filling missing ADR, K/D, KAST, aim or other inputs with synthetic defaults. Check DATA SOURCES and RAW SOURCES to see which real metrics were returned.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const radarData = [
    { label: 'Mechanics', value: skill_report.mechanics_score },
    { label: 'Combat', value: skill_report.combat_score },
    { label: 'Game Sense', value: skill_report.game_sense_score },
    { label: 'Utility', value: skill_report.utility_score },
    { label: 'Consistency', value: skill_report.consistency_score },
  ];

  return (
    <div className="w-full space-y-6">
      <div className="border-b border-neutral-800 pb-3">
        <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
          <Target className="w-4 h-4 text-sky-400" />
          <span>Skill & Competitive Rank Fit</span>
        </h2>
        <p className="text-xs text-neutral-400 mt-0.5">
          Explainable heuristic built only from observed canonical metrics. This is an estimate, not a calibrated population model.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 p-5 bg-neutral-900/60 border border-neutral-800 rounded-xl flex flex-col items-center gap-3 min-w-0">
          <div className="w-full flex items-center justify-between flex-wrap gap-2 text-xs font-mono text-neutral-400 mb-2">
            <span className="uppercase tracking-wider">Skill Profile Dimensions</span>
            <span className="text-sky-400">{skill_report.model_version}</span>
          </div>
          <div className="w-full py-2">{radarData.every(d=>d.value !== null) ? <RadarChart data={radarData.map(d=>({...d,value:d.value!}))} size={440} primaryLabel={profile.nickname} /> : <p className="text-xs text-neutral-400">Radar unavailable: one or more dimensions are missing.</p>}</div>
          <div className="w-full grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2 pt-3 border-t border-neutral-800 text-center">
            {radarData.map((d) => (
              <div key={d.label} className="p-1.5 bg-neutral-950 rounded">
                <div className="text-xs text-neutral-400 break-words font-mono">{d.label}</div>
                <div className="text-xs font-bold font-mono text-neutral-200 mt-0.5">{d.value ?? 'N/A'}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="p-5 bg-neutral-900/60 border border-neutral-800 rounded-xl space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-neutral-400">
              <span className="uppercase tracking-wider">Rating Fit Heuristic</span>
              <span>Classification: <strong className="text-white">{skill_report.classification}</strong></span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-lg">
                <div className="text-xs font-mono text-neutral-400">Current Premier</div>
                <div className="text-xl font-bold font-mono text-white mt-1">{rank_prediction.current_premier ? rank_prediction.current_premier.toLocaleString() : 'N/A'}</div>
                <div className="text-xs font-mono text-neutral-400 mt-0.5">Observed rating</div>
              </div>
              <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-lg">
                <div className="text-xs font-mono text-neutral-400">Heuristic Premier estimate</div>
                <div className="text-xl font-bold font-mono text-purple-300 mt-1">{rankReady ? (rank_prediction.expected_premier?.toLocaleString() ?? 'N/A') : 'N/A'}</div>
                <div className="text-xs font-mono text-neutral-400 mt-0.5">Heuristic estimate</div>
              </div>
              <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-lg">
                <div className="text-xs font-mono text-neutral-400">Net Delta</div>
                <div className="text-xl font-bold font-mono mt-1 flex items-center gap-1">
                  {rankReady && rank_prediction.premier_delta !== null ? (
                    rank_prediction.premier_delta >= 0 ? (
                      <span className="text-emerald-400 flex items-center"><ArrowUpRight className="w-4 h-4" /><span>+{rank_prediction.premier_delta.toLocaleString()}</span></span>
                    ) : (
                      <span className="text-amber-400 flex items-center"><ArrowDownRight className="w-4 h-4" /><span>{rank_prediction.premier_delta.toLocaleString()}</span></span>
                    )
                  ) : <span className="text-neutral-400">N/A</span>}
                </div>
                <div className="text-xs font-mono text-neutral-400 mt-0.5">Current vs estimate</div>
              </div>
            </div>

            <div className="p-3.5 bg-neutral-950 border border-neutral-800 rounded-lg space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-neutral-400">Heuristic skill index (not a percentile):</span>
                <span className="text-sky-400 font-bold">{skill_report.heuristic_skill_index ?? 'N/A'}/100</span>
              </div>
              <div className="w-full h-2 bg-neutral-900 rounded-full overflow-hidden">
                <div className="h-full bg-sky-500 transition-all duration-500" style={{ width: `${Math.min(100, skill_report.heuristic_skill_index ?? 0)}%` }} />
              </div>
              <div className="text-xs text-neutral-400 font-mono">
                Based on: {skill_report.based_on_metrics.length ? skill_report.based_on_metrics.join(', ') : 'N/A'}
              </div>
            </div>
          </div>

          <div className="p-5 bg-neutral-900/60 border border-neutral-800 rounded-xl space-y-3">
            <div className="text-xs font-mono text-neutral-400 uppercase tracking-wider flex items-center justify-between">
              <span>Why This Result?</span>
              <span>{(skill_report.confidence * 100).toFixed(0)}/100 Data quality</span>
            </div>
            <div className="space-y-2">
              {!skill_report.supporting_evidence.length && !skill_report.contradicting_evidence.length && <p className="text-sm text-neutral-400">No additional evidence items were generated. See the observed input metrics above.</p>}
              {skill_report.supporting_evidence.map((ev) => (
                <div key={ev.id} className="p-3 bg-neutral-950/80 border border-emerald-950 rounded-lg flex items-start gap-2.5 text-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div><div className="font-semibold text-neutral-200">{ev.title}</div><div className="text-neutral-400 text-[11px] mt-0.5">{ev.description}</div></div>
                </div>
              ))}
              {skill_report.contradicting_evidence.map((ev) => (
                <div key={ev.id} className="p-3 bg-neutral-950/80 border border-amber-950 rounded-lg flex items-start gap-2.5 text-xs">
                  <XCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div><div className="font-semibold text-neutral-200">{ev.title}</div><div className="text-neutral-400 text-[11px] mt-0.5">{ev.description}</div></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
