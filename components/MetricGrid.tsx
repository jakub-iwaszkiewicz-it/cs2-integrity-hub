'use client';

import React, { useState } from 'react';
import { UnifiedMetric } from '@/lib/types/player';
import { MetricDetailModal } from './MetricDetailModal';
import { AlertCircle, Layers } from 'lucide-react';

interface MetricGridProps {
  metrics: Record<string, UnifiedMetric>;
}

export const MetricGrid: React.FC<MetricGridProps> = ({ metrics }) => {
  const [selectedMetric, setSelectedMetric] = useState<UnifiedMetric | null>(null);
  const [activeCategory, setActiveCategory] = useState<'all' | 'mechanics' | 'combat' | 'round_impact' | 'utility' | 'positioning'>('all');

  const metricList = Object.values(metrics).filter((m) => {
    if (activeCategory === 'all') return true;
    return m.category === activeCategory;
  });

  const getAgreementBadge = (agreement: string, hasConflict: boolean) => {
    if (hasConflict) {
      return (
        <span className="flex items-center gap-1 text-[10px] font-mono text-red-400">
          <AlertCircle className="w-3 h-3 text-red-400" />
          <span>CONFLICT</span>
        </span>
      );
    }
    switch (agreement) {
      case 'NOT_APPLICABLE':
        return <span className="text-[10px] font-mono text-neutral-500">NO COMPARISON</span>;
      case 'VERY_HIGH':
        return <span className="text-[10px] font-mono text-emerald-400">HIGH AGREE</span>;
      case 'HIGH':
        return <span className="text-[10px] font-mono text-emerald-400/80">AGREE</span>;
      case 'MEDIUM':
        return <span className="text-[10px] font-mono text-neutral-400">MODERATE</span>;
      case 'LOW':
        return <span className="text-[10px] font-mono text-amber-400">DISPERSION</span>;
      default:
        return null;
    }
  };

  return (
    <div className="w-full space-y-4">
      {/* Category Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 pb-3">
        <div>
          <h2 className="text-base font-bold text-white tracking-tight">Unified Metric Telemetry</h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Source-traceable values with compatible aggregation only where provider policy and methodology permit it. Click a metric for raw observations.
          </p>
        </div>

        {/* Segmented Category Buttons */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-900 border border-neutral-800 rounded-lg text-xs">
          {[
            { id: 'all', label: 'All Metrics' },
            { id: 'mechanics', label: 'Mechanics' },
            { id: 'combat', label: 'Combat' },
            { id: 'round_impact', label: 'Round Impact' },
            { id: 'utility', label: 'Utility' },
            { id: 'positioning', label: 'Positioning' },
          ].map((cat) => (
            <button
              key={cat.id}
              aria-pressed={activeCategory === cat.id}
              onClick={() => setActiveCategory(cat.id as typeof activeCategory)}
              className={`px-3 py-1.5 rounded-md font-mono text-xs transition-colors cursor-pointer ${
                activeCategory === cat.id
                  ? 'bg-neutral-800 text-sky-400 font-semibold shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Metric Cards */}
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
        {metricList.map((m) => {
          const isObserved = m.source_count > 0 && m.display_value !== 'N/A';
          return (
            <button
              key={m.metric_id}
              aria-haspopup="dialog"
              onClick={() => setSelectedMetric(m)}
              className={`p-3.5 bg-neutral-900/60 hover:bg-neutral-900/90 border rounded-xl text-left transition-all group flex flex-col justify-between ${
                m.has_conflict
                  ? 'border-red-800/80 hover:border-red-700 bg-red-950/10'
                  : 'border-neutral-800 hover:border-neutral-700'
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-2 w-full">
                <span className="text-xs font-medium text-neutral-300 break-words group-hover:text-sky-300 transition-colors">
                  {m.label}
                </span>
                {m.source_count > 0 && (
                  <span className="text-[10px] font-mono text-neutral-500 shrink-0">
                    {m.source_count} {m.source_count === 1 ? 'src' : 'srcs'}
                  </span>
                )}
              </div>

              {/* Metric Value */}
              <div className="my-2">
                <div className={`text-xl sm:text-2xl font-bold font-mono tabular-nums ${isObserved ? 'text-white' : 'text-neutral-500'}`}>
                  {m.display_value}
                </div>
                <div className="text-[10px] font-mono text-neutral-400 break-words mt-0.5">
                  {isObserved ? m.unit : (
                    'Not returned by active providers'
                  )}
                </div>
              </div>

              {/* Footer info: Agreement + Confidence */}
              <div className="pt-2 border-t border-neutral-800/80 w-full flex items-center justify-between flex-wrap gap-1 text-[10px]">
                {isObserved ? (
                  <>
                    <div>{getAgreementBadge(m.source_agreement, m.has_conflict)}</div>
                    <span className="font-mono text-neutral-400">
                      {(m.confidence * 100).toFixed(0)}% conf
                    </span>
                  </>
                ) : (
                  <span className="text-neutral-500 font-mono text-[10px] flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-neutral-600" />
                    <span>N/A • No observed source</span>
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Metric Detail Modal */}
      {selectedMetric && (
        <MetricDetailModal
          metric={selectedMetric}
          onClose={() => setSelectedMetric(null)}
        />
      )}
    </div>
  );
};
