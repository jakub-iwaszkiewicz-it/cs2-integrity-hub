// Unified Statistics Aggregation Engine
// Preserves source lineage and combines only semantically compatible observations whose provider policy permits derived aggregation.

import {
  CanonicalMetricId,
  RawMetricValue,
  UnifiedMetric,
  AgreementLevel,
} from '@/lib/types/player';
import { MetricNormalizer } from './normalizer';
import { originKey, analysisAllowed } from './metric-policy';

const RECENT_WINDOWS = new Set(['last_5', 'last_10', 'last_20', 'last_30', 'recent_season']);

// Shared weighting formula for diagnostics; eligibility is decided by the aggregator.
export function aggregationWeight(source: RawMetricValue): number {
  const sampleWeight = source.sample_size
    ? Math.min(1, 0.72 + Math.min(source.sample_size, 50) / 50 * 0.28)
    : 0.78;
  return source.source_reliability * source.methodology_compatibility * source.confidence * sampleWeight;
}

export class StatisticsAggregator {
  public static aggregateAll(rawMetrics: RawMetricValue[]): Record<CanonicalMetricId, UnifiedMetric> {
    const grouped = new Map<CanonicalMetricId, RawMetricValue[]>();

    for (const raw of rawMetrics) {
      if (!Number.isFinite(raw.raw_value) || !MetricNormalizer.CANONICAL_SPECS[raw.metric_id]) continue;
      if (![raw.confidence, raw.source_reliability, raw.methodology_compatibility].every((v) => Number.isFinite(v) && v >= 0 && v <= 1)) continue;
      if (raw.methodology_compatibility < 0.5 || raw.confidence === 0 || raw.source_reliability === 0) continue;
      if (raw.sample_size !== null && (!Number.isSafeInteger(raw.sample_size) || raw.sample_size < 0)) continue;
      const normalized = MetricNormalizer.normalizeRawValue(raw);
      if (!Number.isFinite(normalized.normalized_value)) continue;
      const list = grouped.get(normalized.metric_id) || [];
      // A relay such as reported.gg can expose several upstream origins for the same
      // canonical metric (FACEIT, CSStats, Scope, CSTracker). Preserve one strongest
      // observation per provider+origin pair instead of collapsing the whole relay.
      const normalizedOrigin = originKey(normalized);
      const existingIndex = list.findIndex((item) =>
        item.provider === normalized.provider && originKey(item) === normalizedOrigin
      );
      if (existingIndex >= 0) {
        const existing = list[existingIndex];
        const score = normalized.confidence * normalized.methodology_compatibility;
        const existingScore = existing.confidence * existing.methodology_compatibility;
        if (score > existingScore) list[existingIndex] = normalized;
      } else {
        list.push(normalized);
      }
      grouped.set(normalized.metric_id, list);
    }

    const result: Partial<Record<CanonicalMetricId, UnifiedMetric>> = {};
    for (const metricId of Object.keys(MetricNormalizer.CANONICAL_SPECS) as CanonicalMetricId[]) {
      result[metricId] = this.aggregateSingleMetric(metricId, grouped.get(metricId) || []);
    }
    return result as Record<CanonicalMetricId, UnifiedMetric>;
  }

  public static aggregateForAnalysis(rawMetrics: RawMetricValue[]): Record<CanonicalMetricId, UnifiedMetric> {
    return this.aggregateAll(rawMetrics.filter(analysisAllowed));
  }

  public static aggregateSingleMetric(metricId: CanonicalMetricId, sources: RawMetricValue[]): UnifiedMetric {
    const spec = MetricNormalizer.CANONICAL_SPECS[metricId];

    if (!sources.length) {
      return {
        metric_id: metricId,
        label: spec.label,
        category: spec.category,
        value: 0,
        display_value: 'N/A',
        unit: spec.unit,
        scale: { min: spec.canonical_min, max: spec.canonical_max, standard_good: spec.standard_good },
        confidence: 0,
        aggregation_method: 'no_aggregation',
        source_count: 0,
        independent_source_count: 0,
        aggregation_source_count: 0,
        source_agreement: 'NOT_APPLICABLE',
        dispersion: 0,
        has_conflict: false,
        calculation_formula: 'No compatible real provider observation was returned for this player.',
        sources: [],
      };
    }

    const aggregationCandidates = sources.filter((source) => source.aggregation_allowed === true && originKey(source) !== 'leetify');
    // Prevent double counting when two websites expose the same underlying telemetry source.
    // Example: csst.at can mirror Leetify values. The strongest observation wins within an independence group.
    const byIndependence = new Map<string, RawMetricValue>();
    for (const source of aggregationCandidates) {
      const key = originKey(source);
      const current = byIndependence.get(key);
      const score = source.source_reliability * source.confidence * source.methodology_compatibility;
      const currentScore = current ? current.source_reliability * current.confidence * current.methodology_compatibility : -1;
      if (!current || score > currentScore) byIndependence.set(key, source);
    }
    const eligible = Array.from(byIndependence.values());
    const independentSourceCount = new Set(sources.map((source) => originKey(source))).size;

    // A source may explicitly prohibit derived/recalculated values. Preserve its exact value in RAW SOURCES.
    // If no source permits aggregation, display the strongest original observation unchanged.
    if (eligible.length === 0) {
      const direct = [...sources].sort((a, b) =>
        (b.source_reliability * b.confidence) - (a.source_reliability * a.confidence)
      )[0];
      const value = direct.normalized_value;
      return {
        metric_id: metricId,
        label: direct.raw_name || spec.label,
        category: spec.category,
        value,
        display_value: spec.formatter(value),
        unit: direct.unit,
        scale: { min: spec.canonical_min, max: spec.canonical_max, standard_good: spec.standard_good },
        confidence: Number(Math.min(0.9, direct.confidence * 0.88).toFixed(2)),
        aggregation_method: 'single_source',
        source_count: sources.length,
        independent_source_count: independentSourceCount,
        aggregation_source_count: 0,
        source_agreement: 'NOT_APPLICABLE',
        dispersion: 0,
        has_conflict: false,
        calculation_formula: `Displayed unchanged from ${direct.provider_name}. Cross-provider averaging is disabled for this observation by provider usage policy. Other source records remain visible for comparison.`,
        sources,
      };
    }

    const protectedSources = sources.filter((source) => source.aggregation_allowed !== true || originKey(source) === 'leetify');
    if (eligible.length < 2 && protectedSources.length > 0) {
      const direct = [...sources].sort((a, b) =>
        (b.source_reliability * b.confidence * b.methodology_compatibility) -
        (a.source_reliability * a.confidence * a.methodology_compatibility)
      )[0];
      const value = direct.normalized_value;
      return {
        metric_id: metricId,
        label: direct.raw_name || spec.label,
        category: spec.category,
        value,
        display_value: spec.formatter(value),
        unit: direct.unit,
        scale: { min: spec.canonical_min, max: spec.canonical_max, standard_good: spec.standard_good },
        confidence: Number(Math.min(0.92, direct.confidence * 0.9).toFixed(2)),
        aggregation_method: 'single_source',
        source_count: sources.length,
        independent_source_count: independentSourceCount,
        aggregation_source_count: eligible.length,
        source_agreement: 'NOT_APPLICABLE',
        dispersion: 0,
        has_conflict: false,
        calculation_formula: `Displayed unchanged from ${direct.provider_name}. At least one observation is protected from derived recalculation and fewer than two independent aggregation-eligible sources remain, so no synthetic cross-provider value is created.`,
        sources,
      };
    }

    if (eligible.length === 1) {
      const source = eligible[0];
      const value = source.normalized_value;
      const excludedCount = sources.filter((item) => item.aggregation_allowed !== true || originKey(item) === 'leetify').length;
      return {
        metric_id: metricId,
        label: source.raw_name || spec.label,
        category: spec.category,
        value,
        display_value: spec.formatter(value),
        unit: source.unit,
        scale: { min: spec.canonical_min, max: spec.canonical_max, standard_good: spec.standard_good },
        confidence: Number(Math.min(0.9, source.confidence * 0.88).toFixed(2)),
        aggregation_method: 'single_source',
        source_count: sources.length,
        independent_source_count: independentSourceCount,
        aggregation_source_count: 1,
        source_agreement: 'NOT_APPLICABLE',
        dispersion: 0,
        has_conflict: false,
        calculation_formula: excludedCount
          ? `Unified value uses the single aggregation-eligible observation from ${source.provider_name}. ${excludedCount} additional provider observation(s) are preserved but excluded from derived averaging by provider policy.`
          : `Single real observation from ${source.provider_name}; cross-source agreement cannot be measured.`,
        sources,
      };
    }

    const values = eligible.map((source) => source.normalized_value);
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
    const variance = values.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);
    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);
    const range = maxValue - minValue;
    const scaleSpan = Math.max(0.0001, spec.canonical_max - spec.canonical_min);
    const relativeSpread = range / scaleSpan;

    let agreement: AgreementLevel = 'HIGH';
    let hasConflict = false;
    if (relativeSpread > 0.25) {
      agreement = 'CONFLICT';
      hasConflict = true;
    } else if (relativeSpread > 0.15) {
      agreement = 'LOW';
    } else if (relativeSpread > 0.08) {
      agreement = 'MEDIUM';
    } else if (relativeSpread <= 0.04) {
      agreement = 'VERY_HIGH';
    }

    const windows = new Set(eligible.map((source) => source.match_window));
    const mixesLifetimeAndRecent = windows.has('lifetime') && Array.from(windows).some((window) => RECENT_WINDOWS.has(window));

    let weightedTotal = 0;
    let weightTotal = 0;
    for (const source of eligible) {
      const weight = aggregationWeight(source);
      weightedTotal += source.normalized_value * weight;
      weightTotal += weight;
    }
    const weightedMean = weightTotal > 0 ? weightedTotal / weightTotal : mean;

    const avgConfidence = eligible.reduce((sum, source) => sum + source.confidence, 0) / eligible.length;
    const sourceBoost = Math.min(0.12, (eligible.length - 1) * 0.045);
    const disagreementPenalty = hasConflict ? 0.3 : agreement === 'LOW' ? 0.14 : agreement === 'MEDIUM' ? 0.05 : 0;
    const windowPenalty = mixesLifetimeAndRecent ? 0.08 : 0;
    const confidence = Math.max(0, Math.min(0.97, avgConfidence + sourceBoost - disagreementPenalty - windowPenalty));
    const excludedCount = sources.filter((item) => item.aggregation_allowed !== true || originKey(item) === 'leetify').length;

    return {
      metric_id: metricId,
      label: spec.label,
      category: spec.category,
      value: Number(weightedMean.toFixed(3)),
      display_value: spec.formatter(weightedMean),
      unit: spec.unit,
      scale: { min: spec.canonical_min, max: spec.canonical_max, standard_good: spec.standard_good },
      confidence: Number(confidence.toFixed(2)),
      aggregation_method: 'weighted_mean',
      source_count: sources.length,
      independent_source_count: independentSourceCount,
      aggregation_source_count: eligible.length,
      source_agreement: agreement,
      dispersion: Number(stdDev.toFixed(3)),
      has_conflict: hasConflict,
      conflict_description: hasConflict
        ? `Aggregation-eligible sources disagree materially: ${minValue.toFixed(2)} to ${maxValue.toFixed(2)} ${spec.unit}. The unified value has reduced confidence.`
        : undefined,
      calculation_formula: `Weighted mean across ${eligible.length} compatible, aggregation-eligible provider observations. Weights use provider reliability, methodology compatibility, sample size and source confidence${mixesLifetimeAndRecent ? '; mixed time windows reduce confidence' : ''}${excludedCount ? `; ${excludedCount} source record(s) were preserved but excluded from the derived average by provider policy` : ''}.`,
      sources,
    };
  }
}
