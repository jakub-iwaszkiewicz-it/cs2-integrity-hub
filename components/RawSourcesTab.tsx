'use client';

import React, { useMemo, useState } from 'react';
import { UnifiedPlayerProfile, ProviderId } from '@/lib/types/player';
import { Database } from 'lucide-react';

interface RawSourcesTabProps {
  profile: UnifiedPlayerProfile;
}

export const RawSourcesTab: React.FC<RawSourcesTabProps> = ({ profile }) => {
  const initial = profile.provider_statuses.find((p) => p.player_data_status === 'DATA_AVAILABLE' || p.player_data_status === 'PARTIAL_DATA')?.id ?? profile.provider_statuses[0]?.id ?? 'steam';
  const [selectedProvider, setSelectedProvider] = useState<ProviderId>(initial);
  const providerList = profile.provider_statuses;
  const status = providerList.find((provider) => provider.id === selectedProvider);

  const providerMetrics = useMemo(() => Object.values(profile.unified_metrics)
    .flatMap((metric) => metric.sources)
    .filter((source) => source.provider === selectedProvider), [profile.unified_metrics, selectedProvider]);

  return (
    <div className="w-full space-y-6">
      <div className="border-b border-neutral-800 pb-3">
        <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2"><Database className="w-4 h-4 text-sky-400" /><span>Raw Sources & Canonical Mapping</span></h2>
        <p className="text-xs text-neutral-400 mt-0.5">{profile.is_demo_mode ? 'Inspect fictional observations, canonical mappings and source lineage. No provider was queried.' : 'Inspect returned observations, canonical mappings and unmapped fields. Secret headers and API keys are never included.'}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-3 space-y-2">
          {providerList.map((provider) => {
            const selected = selectedProvider === provider.id;
            const hasPlayerData = provider.player_data_status === 'DATA_AVAILABLE' || provider.player_data_status === 'PARTIAL_DATA';
            return (
              <button key={provider.id} aria-pressed={selected} onClick={() => setSelectedProvider(provider.id)} className={`w-full p-3 rounded-lg border text-left transition-all ${selected ? 'bg-neutral-900 border-sky-500' : 'bg-neutral-900/40 border-neutral-800 hover:border-neutral-700'}`}>
                <div className="flex items-center justify-between gap-3">
                  <div><div className="text-xs font-semibold text-white">{provider.name}</div><div className="text-[10px] font-mono text-neutral-400">{provider.source_role} · {profile.is_demo_mode ? 'LOCAL FIXTURE' : provider.integration_type.replaceAll('_', ' ')}</div></div>
                  <div className="text-right"><div className={hasPlayerData ? 'text-[10px] font-mono text-emerald-400' : 'text-[10px] font-mono text-neutral-400'}>{provider.player_data_status}</div><div className="text-[11px] text-neutral-400 font-mono">{provider.canonical_metric_count ?? 0} mapped</div></div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-9 min-w-0 space-y-4">
          {status && (
            <>
              <div className="p-5 bg-neutral-900/60 border border-neutral-800 rounded-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-base font-bold text-white">{status.name}</h3>{!profile.is_demo_mode && (status.profile_url || status.endpoint_url) && (<a href={status.profile_url ?? status.endpoint_url} target="_blank" rel="noreferrer noopener" className="text-[10px] font-mono text-sky-400 hover:underline break-all">{status.profile_url ?? status.endpoint_url}</a>)}</div><div className="text-[10px] font-mono text-neutral-400">{profile.is_demo_mode ? 'OFFLINE FIXTURE' : status.transport_status} / {status.player_data_status}</div></div>
                <div className="grid grid-cols-3 gap-2 text-[10px] font-mono"><div className="p-2 bg-neutral-950 border border-neutral-800 rounded"><span className="text-neutral-400">RAW FIELDS</span><div className="text-white mt-1">{status.raw_field_count ?? 0}</div></div><div className="p-2 bg-neutral-950 border border-neutral-800 rounded"><span className="text-neutral-400">CANONICAL</span><div className="text-white mt-1">{status.canonical_metric_count ?? 0}</div></div><div className="p-2 bg-neutral-950 border border-neutral-800 rounded"><span className="text-neutral-400">UNMAPPED</span><div className="text-white mt-1">{status.unmapped_fields?.length ?? 0}</div></div></div>
                {status.last_error && <div className="text-[10px] font-mono text-amber-400 bg-amber-950/20 border border-amber-900/40 rounded p-2">{status.last_error}</div>}
              </div>

              <div className="p-5 bg-neutral-900/60 border border-neutral-800 rounded-xl space-y-3">
                <div className="text-xs font-mono text-neutral-400 uppercase tracking-wider">Mapped Metric Observations ({providerMetrics.length})</div>
                {providerMetrics.length ? (
                  <div className="overflow-x-auto"><table className="w-full text-left text-xs font-mono border border-neutral-800 rounded-lg overflow-hidden"><thead className="bg-neutral-950 text-neutral-400 text-[11px]"><tr><th className="p-2.5">Canonical</th><th className="p-2.5">Raw name</th><th className="p-2.5">Raw</th><th className="p-2.5">Normalized</th><th className="p-2.5">Window</th><th className="p-2.5">Sample</th></tr></thead><tbody className="divide-y divide-neutral-800">{providerMetrics.map((metric, index) => <tr className="hover:bg-neutral-800/40" key={`${metric.metric_id}-${index}`}><td className="p-2.5 text-white">{metric.metric_id}</td><td className="p-2.5 text-neutral-400"><div>{metric.raw_name}</div>{metric.source_origin && <div className="text-[11px] text-neutral-400 mt-0.5">{metric.source_origin}</div>}</td><td className="p-2.5 text-sky-400"><div>{metric.raw_value}</div><div className="text-[11px] text-neutral-400">scale {metric.raw_scale.min}–{metric.raw_scale.max}</div></td><td className="p-2.5 text-neutral-200"><div>{metric.normalized_value} {metric.unit}</div>{metric.aggregation_allowed === false && <div className="text-[11px] text-amber-400 mt-0.5">direct only</div>}</td><td className="p-2.5 text-neutral-400">{metric.match_window}</td><td className="p-2.5 text-neutral-400">{metric.sample_size ?? 'N/A'}</td></tr>)}</tbody></table></div>
                ) : <div className="p-5 border border-dashed border-neutral-800 rounded-lg text-center text-xs font-mono text-neutral-400">No canonical numerical metrics mapped from this provider.</div>}
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <div className="p-4 bg-neutral-900/60 border border-neutral-800 rounded-xl space-y-2"><div className="text-xs font-mono text-neutral-400 uppercase">Sanitized Raw Fields</div><pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all text-[10px] leading-relaxed text-neutral-400 bg-neutral-950 border border-neutral-800 rounded p-3">{JSON.stringify(status.raw_payload_sanitized ?? {}, null, 2)}</pre></div>
                <div className="p-4 bg-neutral-900/60 border border-neutral-800 rounded-xl space-y-2"><div className="text-xs font-mono text-neutral-400 uppercase">Unmapped Provider Fields</div>{status.unmapped_fields?.length ? <div className="max-h-80 overflow-auto flex flex-wrap gap-1.5">{status.unmapped_fields.map((field) => <span key={field} className="px-2 py-1 bg-neutral-950 border border-neutral-800 rounded text-[10px] font-mono text-neutral-400">{field}</span>)}</div> : <div className="text-xs text-neutral-400">No unmapped fields reported.</div>}</div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
