'use client';

import React from 'react';
import { UnifiedPlayerProfile } from '@/lib/types/player';
import { ShieldCheck, ShieldAlert, AlertTriangle, Eye, Crosshair, CheckCircle2, Info } from 'lucide-react';

interface IntegritySectionProps {
  profile: UnifiedPlayerProfile;
}

export const IntegritySection: React.FC<IntegritySectionProps> = ({ profile }) => {
  const { integrity_report } = profile;

  if (integrity_report.analysis_status === 'INSUFFICIENT_DATA') {
    return (
      <div className="w-full space-y-6">
        <div className="border-b border-neutral-800 pb-3">
          <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Integrity & Telemetry Anomaly Screening</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">{profile.is_demo_mode ? 'Synthetic telemetry and simulated account status only.' : 'Conservative screening based only on real provider telemetry and authoritative ban records.'}</p>
        </div>
        <div className="p-3 bg-neutral-900 border border-neutral-800 rounded-lg text-xs text-neutral-300">
          {profile.is_demo_mode ? 'Simulated status:' : 'Official status:'} VAC {integrity_report.ban_statuses.vac} · Community {integrity_report.ban_statuses.community} · FACEIT {integrity_report.ban_statuses.faceit}
        </div>
        <div className="p-6 bg-neutral-900/60 border border-amber-900/40 rounded-xl flex items-start gap-3">
          <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="text-sm font-semibold text-neutral-100">Insufficient telemetry for an anomaly score</div>
            <p className="text-xs text-neutral-400 leading-relaxed">No percentage is shown because the current provider set does not expose enough independent aim / reaction / crosshair / combat telemetry. Suspicious event timelines require real DEM analysis and are never synthesized.</p>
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
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Integrity & Telemetry Anomaly Engine</span>
        </h2>
        <p className="text-xs text-neutral-400 mt-0.5">
          {profile.is_demo_mode ? 'Fictional telemetry experiment. No real account or provider was queried.' : 'Conservative heuristic screening of official ban records and observed provider telemetry. Event-level line-of-sight claims require real DEM evidence.'}
        </p>
      </div>

      {/* Mandatory Philosophical Disclaimer */}
      <div className="p-3.5 bg-neutral-900/60 border border-neutral-800 rounded-xl flex items-start gap-3 text-xs text-neutral-300">
        <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
        <div className="leading-relaxed text-[11px] text-neutral-400">
          <strong className="text-neutral-200">Analytical Philosophy & Safety Standard:</strong> {profile.is_demo_mode ? 'All restrictions and observations in this scenario are simulated. High statistical output alone is not evidence of misconduct.' : 'This platform evaluates statistical anomaly scores and official provider records. It never issues subjective accusations. High statistical output alone does not constitute proof of cheating. Authoritative sanctions are strictly reported from official Valve or FACEIT database feeds.'}
        </div>
      </div>

      {/* Anomaly Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Overall Anomaly Score & Official Bans */}
        <div className="lg:col-span-4 p-5 bg-neutral-900/60 border border-neutral-800 rounded-xl space-y-5 flex flex-col justify-between">
          <div>
            <div className="text-xs font-mono text-neutral-400 uppercase tracking-wider">
              Integrity Anomaly Score
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl font-bold font-mono tabular-nums text-white">
                {integrity_report.anomaly_score}/100
              </span>
              <span className="text-xs font-mono text-neutral-400">Anomaly Index</span>
            </div>

            <div className="mt-2 text-xs font-mono">
              <span className="text-neutral-400">Classification: </span>
              <span className={(integrity_report.anomaly_score ?? 0) >= 45 ? 'text-amber-400 font-semibold' : 'text-emerald-400 font-semibold'}>
                {integrity_report.classification}
              </span>
            </div>
          </div>

          {/* Official Bans Status */}
          <div className="p-3.5 bg-neutral-950 border border-neutral-800 rounded-lg space-y-2">
            <div className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider">
              {profile.is_demo_mode ? 'Simulated account records' : 'Authoritative Ban Records'}
            </div>
            <div className="space-y-1.5 text-xs font-mono">
              <div className="flex items-center justify-between">
                <span className="text-neutral-400">Valve Anti-Cheat (VAC):</span>
                {integrity_report.vac_banned === true ? (
                  <span className="text-red-400 font-bold flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" /> ACTIVE BAN
                  </span>
                ) : (
                  <span className={integrity_report.vac_banned === false ? 'text-emerald-400' : 'text-neutral-400'}>{integrity_report.vac_banned === false ? 'NONE REPORTED' : 'UNKNOWN'}</span>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-400">Community Bans:</span>
                {integrity_report.community_banned === true ? (
                  <span className="text-amber-400 font-bold">RESTRICTED</span>
                ) : (
                  <span className={integrity_report.community_banned === false ? 'text-emerald-400' : 'text-neutral-400'}>{integrity_report.community_banned === false ? 'NONE REPORTED' : 'UNKNOWN'}</span>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-400">FACEIT Platform:</span>
                {integrity_report.faceit_banned === true ? (
                  <span className="text-red-400 font-bold">BANNED</span>
                ) : (
                  <span className={integrity_report.faceit_banned === false ? 'text-emerald-400' : 'text-neutral-400'}>{integrity_report.faceit_banned === false ? 'NONE REPORTED' : 'UNKNOWN'}</span>
                )}
              </div>
            </div>
          </div>

          <div className="text-[11px] font-mono text-neutral-500 pt-2 border-t border-neutral-800 flex justify-between">
            <span>Model: {integrity_report.model_version}</span>
            <span>Data quality: {(integrity_report.confidence * 100).toFixed(0)}/100</span>
          </div>
        </div>

        {/* Right: Sub-dimension meters & Suspicious Events Timeline */}
        <div className="lg:col-span-8 space-y-4">
          {/* Telemetry Sub-anomaly meters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 bg-neutral-900/60 border border-neutral-800 rounded-lg space-y-1">
              <div className="text-[10px] font-mono text-neutral-400 flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5 text-neutral-500" />
                <span>Aim Mechanics Anomaly</span>
              </div>
              <div className="text-xl font-bold font-mono text-white">
                {integrity_report.statistical_aim_anomaly === null ? 'N/A' : integrity_report.statistical_aim_anomaly + '/100'}
              </div>
              <div className="text-[10px] font-mono text-neutral-500">
                Provider aim telemetry only
              </div>
            </div>

            <div className="p-3.5 bg-neutral-900/60 border border-neutral-800 rounded-lg space-y-1">
              <div className="text-[10px] font-mono text-neutral-400 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-neutral-500" />
                <span>Vision & Line of Sight</span>
              </div>
              <div className="text-xl font-bold font-mono text-white">
                {integrity_report.vision_anomaly === null ? 'N/A' : integrity_report.vision_anomaly + '/100'}
              </div>
              <div className="text-[10px] font-mono text-neutral-500">
                Requires real DEM evidence
              </div>
            </div>

            <div className="p-3.5 bg-neutral-900/60 border border-neutral-800 rounded-lg space-y-1">
              <div className="text-[10px] font-mono text-neutral-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-neutral-500" />
                <span>Longitudinal Consistency</span>
              </div>
              <div className="text-xl font-bold font-mono text-white">
                {integrity_report.consistency_anomaly === null ? 'N/A' : integrity_report.consistency_anomaly + '/100'}
              </div>
              <div className="text-[10px] font-mono text-neutral-500">
                Provider statistical context
              </div>
            </div>
          </div>

          {/* Suspicious Events List */}
          <div className="p-5 bg-neutral-900/60 border border-neutral-800 rounded-xl space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-neutral-400 uppercase tracking-wider">
              <span>Telemetry Timestamp Audit</span>
              <span>{integrity_report.suspicious_events.length} Flagged Events</span>
            </div>

            {integrity_report.suspicious_events.length > 0 ? (
              <div className="space-y-2">
                {integrity_report.suspicious_events.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-3 bg-neutral-950 border border-neutral-800 rounded-lg text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between font-mono">
                      <div className="flex items-center gap-2">
                        <span className="text-amber-400 font-semibold">{evt.event_type}</span>
                        <span className="text-neutral-500 text-[11px]">
                          Round {evt.round} ({evt.timestamp})
                        </span>
                      </div>
                      <span className="text-[10px] text-neutral-400">
                        Severity: <strong className="text-neutral-200">{evt.severity}</strong> · {(evt.confidence * 100).toFixed(0)}% conf
                      </span>
                    </div>

                    <p className="text-neutral-300 text-[11px] leading-relaxed">
                      {evt.description}
                    </p>

                    <div className="text-[10px] font-mono text-neutral-500 pt-1 flex items-center justify-between">
                      <span>Context: {evt.context}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 bg-neutral-950 border border-dashed border-neutral-800 rounded-lg text-center text-xs font-mono text-neutral-500">
                No real DEM event timeline is available for this profile. Provider statistics alone do not generate synthetic suspicious events.
              </div>
            )}
          </div>

          {/* Evidence Cards */}
          <div className="p-5 bg-neutral-900/60 border border-neutral-800 rounded-xl space-y-3">
            <div className="text-xs font-mono text-neutral-400 uppercase tracking-wider">
              Supporting vs Contradicting Factors
            </div>

            <div className="space-y-2">
              {integrity_report.supporting_evidence.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 bg-neutral-950 border border-amber-950 rounded-lg flex items-start gap-2.5 text-xs"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-neutral-200">{ev.title}</div>
                    <div className="text-neutral-400 text-[11px] mt-0.5">{ev.description}</div>
                  </div>
                </div>
              ))}

              {integrity_report.contradicting_evidence.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 bg-neutral-950 border border-emerald-950 rounded-lg flex items-start gap-2.5 text-xs"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-neutral-200">{ev.title}</div>
                    <div className="text-neutral-400 text-[11px] mt-0.5">{ev.description}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
