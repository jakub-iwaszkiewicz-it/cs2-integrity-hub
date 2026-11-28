'use client';

import React, { useState } from 'react';
import { ProviderHealth } from '@/lib/types/player';
import { Database, Key, RefreshCw } from 'lucide-react';

interface DataSourcesViewProps {
  statuses: ProviderHealth[];
  synthetic?: boolean;
  onRefreshStatuses: () => void;
  isLoading?: boolean;
}

export const DataSourcesView: React.FC<DataSourcesViewProps> = ({ statuses, onRefreshStatuses, isLoading = false, synthetic = false }) => {
  const [filter, setFilter] = useState<'all' | 'data' | 'unavailable'>('all');
  const filtered = statuses.filter((status) => {
    if (filter === 'data') return status.player_data_status === 'DATA_AVAILABLE' || status.player_data_status === 'PARTIAL_DATA';
    if (filter === 'unavailable') return status.player_data_status === 'INTEGRATION_UNAVAILABLE' || status.status === 'UNAVAILABLE';
    return true;
  });

  const automated = statuses.filter((status) => status.source_role !== 'REFERENCE');
  const withData = automated.filter((status) => status.player_data_status === 'DATA_AVAILABLE' || status.player_data_status === 'PARTIAL_DATA').length;
  const referenceCount = statuses.length - automated.length;

  return (
    <div className="w-full space-y-6">
      <div className="border-b border-neutral-800 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2"><Database className="w-4 h-4 text-emerald-400" /><span>Provider Transport & Player Data Diagnostics</span></h2>
          <p className="text-xs text-neutral-400 mt-0.5">{synthetic ? "Local observations and their quality metadata; transport is not applicable." : "Transport connectivity and player-specific data availability are tracked separately. Reachable does not mean useful telemetry was returned."}</p>
        </div>
        <button onClick={onRefreshStatuses} disabled={isLoading} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-200 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto">
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-sky-400' : ''}`} /><span>{synthetic ? 'Reset synthetic profile' : 'Refresh Player Data'}</span>
        </button>
      </div>

      {synthetic ? <p className="text-xs text-sky-300">Local synthetic fixtures only. No external provider was contacted.</p> : <div className="p-4 bg-neutral-900/60 border border-neutral-800 rounded-xl space-y-2 text-xs">
        <div className="flex items-center gap-2 text-sky-300 font-semibold"><Key className="w-4 h-4 text-sky-400" /><span>Server-Side Credentials</span></div>
        <p className="text-neutral-400 leading-relaxed text-[11px]">Configure provider credentials only in server environment variables according to the local README. The UI never displays secret values.</p>
      </div>}

      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
        <span className="text-neutral-400">{synthetic ? 'Synthetic sources:' : 'Automated player-data integrations:'} <strong className="text-white">{withData}/{automated.length}</strong></span>
        <span className="text-neutral-400">Reference links: <strong className="text-neutral-300">{referenceCount}</strong></span>
        {(['all', 'data', 'unavailable'] as const).map((item) => (
          <button key={item} aria-pressed={filter === item} onClick={() => setFilter(item)} className={`px-3 py-1.5 rounded-md border ${filter === item ? 'bg-neutral-800 border-neutral-700 text-sky-400' : 'bg-neutral-900 border-neutral-800 text-neutral-400'}`}>{item.toUpperCase()}</button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {!filtered.length && <p className="text-sm text-neutral-400">No sources match this filter.</p>}
        {filtered.map((provider) => (
          <div key={provider.id} className="p-4 bg-neutral-900/60 border border-neutral-800 rounded-xl space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div><h3 className="text-sm font-bold text-white">{provider.name}</h3>{!synthetic && (provider.profile_url || provider.endpoint_url) && (<a href={provider.profile_url ?? provider.endpoint_url} target="_blank" rel="noreferrer noopener" className="text-[10px] font-mono text-neutral-400 hover:text-sky-400 underline-offset-2 hover:underline break-all">{provider.profile_url ?? provider.endpoint_url}</a>)}{provider.profile_url && provider.profile_url !== provider.endpoint_url && <div className="text-[11px] text-sky-400 mt-1">DIRECT PLAYER PROFILE</div>}<div className="text-[11px] font-mono text-violet-400 mt-1">{provider.source_role} · {synthetic ? 'LOCAL FIXTURE' : provider.integration_type.replaceAll('_', ' ')}</div></div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-neutral-700 text-neutral-300">{provider.status}</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
              <div className="p-2 bg-neutral-950 border border-neutral-800 rounded"><div className="text-neutral-400">TRANSPORT</div><div className={provider.transport_status === 'CONNECTED' ? 'text-emerald-400 mt-0.5' : 'text-amber-400 mt-0.5'}>{synthetic ? 'OFFLINE' : provider.transport_status}</div></div>
              <div className="p-2 bg-neutral-950 border border-neutral-800 rounded"><div className="text-neutral-400">PLAYER DATA</div><div className={(provider.player_data_status === 'DATA_AVAILABLE' || provider.player_data_status === 'PARTIAL_DATA') ? 'text-sky-400 mt-0.5' : 'text-neutral-400 mt-0.5'}>{provider.player_data_status}</div></div>
              <div className="p-2 bg-neutral-950 border border-neutral-800 rounded"><div className="text-neutral-400">RAW FIELDS</div><div className="text-white mt-0.5">{provider.raw_field_count ?? 0}</div></div>
              <div className="p-2 bg-neutral-950 border border-neutral-800 rounded"><div className="text-neutral-400">METRICS</div><div className="text-white mt-0.5">{provider.canonical_metric_count ?? 0}</div></div>
            </div>

            <p className="text-[11px] text-neutral-400 leading-relaxed">{provider.description}</p>
            {provider.last_error && <div className="text-[10px] font-mono text-amber-400/90 bg-amber-950/20 p-2 rounded border border-amber-900/40">{provider.last_error}</div>}
            <div className="pt-2 border-t border-neutral-800 text-[10px] font-mono text-neutral-400 flex justify-between"><span>{synthetic ? 'No network timing' : `${provider.latency_ms}ms`}</span><span>Reliability {(provider.reliability_score * 100).toFixed(0)}%</span></div>
          </div>
        ))}
      </div>
    </div>
  );
};
