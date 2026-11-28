'use client';

import React from 'react';
import { UnifiedPlayerProfile } from '@/lib/types/player';
import { UserCheck, CheckCircle2, XCircle, Clock, Calendar, Hash, ArrowUpRight, Info } from 'lucide-react';

interface SmurfSectionProps {
  profile: UnifiedPlayerProfile;
}

export const SmurfSection: React.FC<SmurfSectionProps> = ({ profile }) => {
  const { smurf_report, rank_prediction } = profile;

  if (smurf_report.analysis_status === 'INSUFFICIENT_DATA') {
    return (
      <div className="w-full space-y-6">
        <div className="border-b border-neutral-800 pb-3">
          <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-amber-400" />
            <span>Smurf & Alternate Account Screening</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">Heuristic screening only runs when rank-fit, account context and observed performance data are sufficient.</p>
        </div>
        <div className="p-6 bg-neutral-900/60 border border-amber-900/40 rounded-xl flex items-start gap-3">
          <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="text-sm font-semibold text-neutral-100">Insufficient data for a alternate-account pattern score</div>
            <p className="text-xs text-neutral-400 leading-relaxed">{profile.is_demo_mode ? 'This fictional scenario has insufficient data. Missing context is not evidence.' : 'The app withheld the score instead of treating missing hours, match volume, rank or performance metrics as evidence. Add real provider coverage and refresh the profile.'}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="border-b border-neutral-800 pb-3">
        <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-amber-400" />
          <span>Smurf & Alternate Account Pattern Screening</span>
        </h2>
        <p className="text-xs text-neutral-400 mt-0.5">
          Multi-signal heuristic differentiating rank mismatch, returning-player patterns and possible alternate-account patterns. Intent is never treated as fact.
        </p>
      </div>

      {/* Main Analysis Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Smurf Score & Classification */}
        <div className="lg:col-span-4 p-5 bg-neutral-900/60 border border-neutral-800 rounded-xl flex flex-col justify-between space-y-5">
          <div>
            <div className="text-xs font-mono text-neutral-400 uppercase tracking-wider">
              Alternate-account pattern score
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl font-bold font-mono tabular-nums text-white">
                {smurf_report.alternate_account_pattern_score}/100
              </span>
              <span className="text-xs font-mono text-neutral-400">Heuristic /100</span>
            </div>

            {/* Classification */}
            <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-neutral-950 border border-neutral-800 text-xs font-mono">
              <span className="text-neutral-400">Classification:</span>
              <span className="text-amber-300 font-semibold">{smurf_report.classification}</span>
            </div>
          </div>

          {/* Primary Hypothesis Card */}
          <div className="p-3.5 bg-neutral-950 border border-neutral-800 rounded-lg space-y-1.5">
            <div className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider">
              Possible pattern
            </div>
            <div className="text-sm font-bold text-sky-400">
              {smurf_report.hypothesis}
            </div>
            <p className="text-[11px] text-neutral-400 leading-relaxed">
              {smurf_report.hypothesis === 'ALTERNATE ACCOUNT PATTERN' &&
                'Observed data resembles an alternate-account pattern, without establishing intent: high mechanical ceiling combined with substantial underplacement relative to account age.'}
              {smurf_report.hypothesis === 'RANK MISMATCH' &&
                'Player combat performance significantly outperforms their current assigned matchmaking tier, but account characteristics show normal tenure.'}
              {smurf_report.hypothesis === 'RETURNING PLAYER' &&
                'Mature account tenure with low recent CS2 playtime, consistent with an experienced player re-calibrating after an inactivity hiatus.'}
              {smurf_report.hypothesis === 'NEW ACCOUNT WITH PRIOR EXPERIENCE' &&
                'Fresh account registration exhibiting advanced counter-strafing, pre-aim, and crosshair placement consistent with competitive FPS transition.'}
              {smurf_report.hypothesis === 'NO CLEAR PATTERN' && 'No clear pattern is supported by the available context.'}
              {smurf_report.hypothesis === 'INSUFFICIENT DATA' &&
                (profile.is_demo_mode ? 'Available synthetic observations are insufficient for a heuristic score.' : 'Available real provider data is insufficient for a responsible heuristic score.')}
            </p>
          </div>

          <div className="text-[11px] font-mono text-neutral-500 pt-2 border-t border-neutral-800 flex justify-between">
            <span>Model: {smurf_report.model_version}</span>
            <span>Data quality: {(smurf_report.confidence * 100).toFixed(0)}/100</span>
          </div>
        </div>

        {/* Right: Key Signals Grid & Evidence */}
        <div className="lg:col-span-8 space-y-4">
          {/* Signal Matrix */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-neutral-900/60 border border-neutral-800 rounded-lg">
              <div className="text-[10px] font-mono text-neutral-400 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-neutral-500" />
                <span>Account Age</span>
              </div>
              <div className="text-base font-bold font-mono text-white mt-1">
                {smurf_report.account_age_years !== null
                  ? `${smurf_report.account_age_years} yrs`
                  : 'N/A'}
              </div>
              <div className="text-[10px] font-mono text-neutral-500 mt-0.5">Steam Registration</div>
            </div>

            <div className="p-3 bg-neutral-900/60 border border-neutral-800 rounded-lg">
              <div className="text-[10px] font-mono text-neutral-400 flex items-center gap-1">
                <Clock className="w-3 h-3 text-neutral-500" />
                <span>CS2 Playtime</span>
              </div>
              <div className="text-base font-bold font-mono text-white mt-1">
                {smurf_report.cs2_hours !== null
                  ? `${smurf_report.cs2_hours.toLocaleString()} hrs`
                  : 'Hidden'}
              </div>
              <div className="text-[10px] font-mono text-neutral-500 mt-0.5">Recorded Hours</div>
            </div>

            <div className="p-3 bg-neutral-900/60 border border-neutral-800 rounded-lg">
              <div className="text-[10px] font-mono text-neutral-400 flex items-center gap-1">
                <Hash className="w-3 h-3 text-neutral-500" />
                <span>Match Volume</span>
              </div>
              <div className="text-base font-bold font-mono text-white mt-1">
                {smurf_report.total_matches !== null
                  ? `${smurf_report.total_matches} matches`
                  : 'Incomplete'}
              </div>
              <div className="text-[10px] font-mono text-neutral-500 mt-0.5">Competitive Matches</div>
            </div>

            <div className="p-3 bg-neutral-900/60 border border-neutral-800 rounded-lg">
              <div className="text-[10px] font-mono text-neutral-400 flex items-center gap-1">
                <ArrowUpRight className="w-3 h-3 text-neutral-500" />
                <span>Tier Delta</span>
              </div>
              <div className="text-base font-bold font-mono text-white mt-1">
                {rank_prediction.premier_delta !== null
                  ? `${rank_prediction.premier_delta > 0 ? '+' : ''}${rank_prediction.premier_delta.toLocaleString()}`
                  : 'N/A'}
              </div>
              <div className="text-[10px] font-mono text-neutral-500 mt-0.5">Underplacement</div>
            </div>
          </div>

          {/* Evidence Breakdown: Supporting vs Contradicting */}
          <div className="p-5 bg-neutral-900/60 border border-neutral-800 rounded-xl space-y-4">
            <div className="text-xs font-mono text-neutral-400 uppercase tracking-wider">
              Explainable Evidence Factors
            </div>

            <div className="space-y-2.5">
              {/* Supporting Evidence */}
              {smurf_report.supporting_evidence.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono text-neutral-400">Signals Supporting Alternate Account:</div>
                  {smurf_report.supporting_evidence.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3 bg-neutral-950 border border-neutral-800 rounded-lg flex items-start gap-2.5 text-xs"
                    >
                      <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold text-neutral-200">{ev.title}</div>
                        <div className="text-neutral-400 text-[11px] mt-0.5">{ev.description}</div>
                        {ev.observed_value && (
                          <div className="text-[10px] font-mono text-neutral-500 mt-1">
                            Observed: {ev.observed_value} · Weight: {(ev.weight * 100).toFixed(0)}%
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Contradicting Evidence */}
              {smurf_report.contradicting_evidence.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  <div className="text-[11px] font-mono text-neutral-400">Signals Contradicting Alternate Account:</div>
                  {smurf_report.contradicting_evidence.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3 bg-neutral-950 border border-neutral-800 rounded-lg flex items-start gap-2.5 text-xs"
                    >
                      <XCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold text-neutral-200">{ev.title}</div>
                        <div className="text-neutral-400 text-[11px] mt-0.5">{ev.description}</div>
                        {ev.observed_value && (
                          <div className="text-[10px] font-mono text-neutral-500 mt-1">
                            Observed: {ev.observed_value}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
