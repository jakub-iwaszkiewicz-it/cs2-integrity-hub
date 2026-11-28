'use client';

import React from 'react';
import { ExternalSignal, SourceLineageSummary } from '@/lib/types/player';
import { ExternalLink, GitBranch, ShieldAlert } from 'lucide-react';

interface ExternalSignalsSectionProps {
  signals: ExternalSignal[];
  lineage: SourceLineageSummary[];
}

export const ExternalSignalsSection: React.FC<ExternalSignalsSectionProps> = ({ signals, lineage }) => {
  const relays = lineage.filter((item) => item.source_role === 'RELAY' && item.observed_metric_count > 0);
  if (!signals.length && !relays.length) return null;

  return (
    <section className="space-y-4">
      <div className="border-b border-neutral-800 pb-3">
        <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-violet-400" />
          <span>External Signals & Source Lineage</span>
        </h2>
        <p className="text-xs text-neutral-400 mt-0.5">Third-party scores stay separate from gameplay metrics. Relay sources preserve the original provider key so one Leetify/FACEIT measurement is never counted several times.</p>
      </div>

      {signals.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {signals.map((signal, index) => (
            <div key={`${signal.provider}-${signal.label}-${index}`} className="p-4 bg-neutral-900/60 border border-neutral-800 rounded-xl space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-violet-400">{signal.provider_name}</div>
                  <div className="text-sm font-semibold text-white mt-1">{signal.label}</div>
                </div>
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              </div>
              <div className="text-2xl font-bold text-neutral-100">{String(signal.value)}{signal.unit ? ` ${signal.unit}` : ''}</div>
              <div className="text-[10px] font-mono text-neutral-500">Context confidence {(signal.confidence * 100).toFixed(0)}%</div>
              <p className="text-[11px] leading-relaxed text-neutral-400">{signal.disclaimer}</p>
              <a href={signal.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] font-mono text-sky-400 hover:text-sky-300">
                Open source <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          ))}
        </div>
      )}

      {relays.length > 0 && (
        <div className="p-4 bg-neutral-900/50 border border-neutral-800 rounded-xl">
          <div className="text-xs font-mono uppercase tracking-wider text-neutral-400 mb-3">Relay lineage</div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
            {relays.map((item) => (
              <div key={item.provider} className="p-3 bg-neutral-950 border border-neutral-800 rounded-lg">
                <div className="text-xs font-semibold text-white">{item.provider}</div>
                <div className="text-[10px] font-mono text-neutral-500 mt-1">Origins: {item.origin_keys.length ? item.origin_keys.join(', ') : 'none parsed'}</div>
                <div className="text-[10px] font-mono text-neutral-500 mt-1">{item.observed_metric_count} observations · {item.aggregation_eligible_count} aggregation-eligible</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
