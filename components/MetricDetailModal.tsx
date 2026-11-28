'use client';

import React, { useEffect, useId, useRef } from 'react';
import { UnifiedMetric } from '@/lib/types/player';
import { X, AlertTriangle, Info } from 'lucide-react';

interface MetricDetailModalProps {
  metric: UnifiedMetric;
  onClose: () => void;
}

export const MetricDetailModal: React.FC<MetricDetailModalProps> = ({ metric, onClose }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const firstControl = useRef<HTMLButtonElement>(null);
  const lastControl = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = dialogRef.current;
    const previous = document.activeElement;
    if (dialog && !dialog.open) dialog.showModal();
    firstControl.current?.focus();
    return () => {
      if (dialog?.open) dialog.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);
  function keepFocusInside(event: React.KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
    const first = firstControl.current;
    const last = lastControl.current;
    if (!first || !last) return;
    // Keep the two boundary controls cyclic in both browser engines.
    // Native dialog still makes the rest of the document inert.
    const active = document.activeElement;
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <dialog ref={dialogRef} onKeyDown={keepFocusInside} aria-labelledby={titleId} onCancel={e=>{e.preventDefault();onClose();}}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-xl max-h-[90dvh] bg-neutral-900 text-neutral-100 border border-neutral-800 rounded-xl shadow-2xl p-0 overflow-hidden backdrop:bg-black/80">
      <div className="flex flex-col max-h-[90dvh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-950/60">
          <div>
            <div className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider">
              Metric Lineage & Audit
            </div>
            <h3 id={titleId} className="text-lg font-bold text-white tracking-tight">{metric.label}</h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close metric inspector"
            ref={firstControl}
            type="button"
            className="p-2 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-sky-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Conflict Alert Banner if detected */}
          {metric.has_conflict && (
            <div className="p-3.5 bg-red-950/30 border border-red-800/80 rounded-lg flex items-start gap-3 text-xs text-red-200">
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-red-300">Source Conflict Detected</div>
                <div className="mt-0.5 text-red-200/90 leading-relaxed">
                  {metric.conflict_description ||
                    'Upstream providers diverge significantly in methodology or time window for this metric. Individual source values are preserved below.'}
                </div>
              </div>
            </div>
          )}

          {/* Aggregated Overview Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-neutral-950 border border-neutral-800/80 rounded-lg">
              <div className="text-[10px] font-mono text-neutral-400">Unified Value</div>
              <div className="text-xl font-bold font-mono text-white mt-0.5">
                {metric.display_value}
              </div>
              <div className="text-[10px] text-neutral-500 font-mono">{metric.unit}</div>
            </div>

            <div className="p-3 bg-neutral-950 border border-neutral-800/80 rounded-lg">
              <div className="text-[10px] font-mono text-neutral-400">Confidence</div>
              <div className="text-xl font-bold font-mono text-sky-400 mt-0.5">
                {(metric.confidence * 100).toFixed(0)}%
              </div>
              <div className="text-[10px] text-neutral-500 font-mono">Source-weighted</div>
            </div>

            <div className="p-3 bg-neutral-950 border border-neutral-800/80 rounded-lg">
              <div className="text-[10px] font-mono text-neutral-400">Agreement</div>
              <div className="text-sm font-bold font-mono text-neutral-200 mt-1">
                {metric.source_agreement}
              </div>
              <div className="text-[10px] text-neutral-500 font-mono">
                σ = {metric.dispersion}
              </div>
            </div>

            <div className="p-3 bg-neutral-950 border border-neutral-800/80 rounded-lg">
              <div className="text-[10px] font-mono text-neutral-400">Active Sources</div>
              <div className="text-xl font-bold font-mono text-purple-300 mt-0.5">
                {metric.source_count}
              </div>
              <div className="text-[10px] text-neutral-500 font-mono">
                {metric.independent_source_count} independent · {metric.aggregation_source_count} aggregated
              </div>
            </div>
          </div>

          {/* Underlying Source Breakdown */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-neutral-400">
              <span className="uppercase tracking-wider">Provider Observations</span>
              <span>{metric.sources.length} Source Records</span>
            </div>

            {metric.sources.length > 0 ? (
              <div className="space-y-2">
                {metric.sources.map((src, idx) => (
                  <div
                    key={`${src.provider}-${idx}`}
                    className="p-3 bg-neutral-950/80 border border-neutral-800 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-white">{src.provider_name}</span>
                        <span className="text-[11px] font-mono text-neutral-400 px-1.5 py-0.2 bg-neutral-900 rounded">
                          {src.raw_name}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-400 font-mono">
                        <span>Window: {src.match_window}</span>
                        <span>·</span>
                        <span>Sample: {src.sample_size !== null ? `${src.sample_size} matches` : 'N/A'}</span>
                        <span>·</span>
                        <span>Reliability: {(src.source_reliability * 100).toFixed(0)}%</span>
                      </div>
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <div className="text-base font-bold font-mono text-sky-400">
                        {src.normalized_value} <span className="text-xs text-neutral-400 font-normal">{src.unit}</span>
                      </div>
                      <div className="text-[10px] text-neutral-500 font-mono">
                        Raw: {src.raw_value} · scale {src.raw_scale.min}–{src.raw_scale.max}
                      </div>
                      {src.source_origin && (
                        <div className="text-[10px] text-neutral-500 max-w-[250px]">Origin: {src.source_origin}</div>
                      )}
                      {src.aggregation_allowed === false && (
                        <div className="text-[10px] text-amber-400">Excluded from cross-source averaging</div>
                      )}
                    </div>
                    {src.aggregation_note && (
                      <div className="sm:basis-full text-[10px] text-neutral-500 leading-relaxed border-t border-neutral-800/70 pt-2">
                        {src.aggregation_note}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 bg-neutral-950/60 border border-dashed border-neutral-800 rounded-lg text-center text-xs text-neutral-500 font-mono">
                No active provider reported raw data for this metric.
              </div>
            )}
          </div>

          {/* Mathematical Aggregation Notes */}
          <div className="p-3 bg-neutral-950/60 border border-neutral-800 rounded-lg text-xs space-y-1">
            <div className="flex items-center gap-1.5 text-neutral-300 font-medium">
              <Info className="w-3.5 h-3.5 text-sky-400" />
              <span>Aggregation Formula & Weighting</span>
            </div>
            <p className="text-neutral-400 text-[11px] leading-relaxed">
              {metric.calculation_formula ||
                'Weighted mean with weights determined by source reliability score, methodology parity, and match sample size.'}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-neutral-800 bg-neutral-950 flex justify-end">
          <button
            onClick={onClose}
            ref={lastControl}
            type="button"
            className="px-4 py-2 text-xs font-medium text-neutral-200 bg-neutral-800 hover:bg-neutral-700 rounded-lg transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-sky-400"
          >
            Close Inspector
          </button>
        </div>
      </div>
    </dialog>
  );
};
