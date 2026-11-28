import type { RawMetricValue, UnifiedMetric } from '@/lib/types/player';

// Conservative local policy, not a legal determination of provider terms.
export function originKey(source: RawMetricValue): string {
  return (source.independence_key?.trim() || source.provider).toLowerCase();
}
export function analysisAllowed(source: RawMetricValue): boolean {
  return source.analysis_allowed !== false && source.aggregation_allowed !== false && originKey(source) !== 'leetify';
}
export function independentAnalysisCount(metrics: UnifiedMetric[]): number {
  return new Set(metrics.flatMap(metric => metric.sources.filter(analysisAllowed).map(originKey))).size;
}
export function analyticalMetricUsable(metric: UnifiedMetric | undefined): boolean {
  return Boolean(metric && metric.source_count > 0 && Number.isFinite(metric.value) &&
    metric.display_value !== 'N/A' && metric.confidence > 0 && !metric.has_conflict &&
    metric.sources.length > 0 && metric.sources.every(analysisAllowed));
}
