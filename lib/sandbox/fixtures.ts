import { MetricNormalizer } from '../engine/normalizer';
import type { CanonicalMetricId, RawMetricValue } from '../types/player';
import { SANDBOX_TIMESTAMP } from './scenarios';
import type { Scenario } from './scenarios';

export type SandboxProvider = 'sandbox-a' | 'sandbox-b' | 'sandbox-relay';
export const SYNTHETIC_SOURCE_NAMES: Readonly<Record<SandboxProvider, string>> = {
  'sandbox-a': 'Synthetic source A',
  'sandbox-b': 'Synthetic source B',
  'sandbox-relay': 'Synthetic relay of A',
};

function observation(scenario: Scenario, metric: CanonicalMetricId, value: number, provider: SandboxProvider): RawMetricValue {
  const spec = MetricNormalizer.CANONICAL_SPECS[metric];
  const origin = provider === 'sandbox-relay' ? 'sandbox-a' : provider;
  const fractional = provider === 'sandbox-b' && spec.unit === '%';
  return {
    metric_id: metric, provider, provider_name: SYNTHETIC_SOURCE_NAMES[provider],
    raw_name: spec.label, raw_value: fractional ? value / 100 : value,
    raw_scale: fractional ? {min:0,max:1} : {min:spec.canonical_min,max:spec.canonical_max},
    normalized_value: value, unit: spec.unit, sample_size: scenario.sample,
    match_window: scenario.sample === 5 ? 'last_5' : 'last_20',
    fetched_at: SANDBOX_TIMESTAMP,
    source_reliability: provider === 'sandbox-relay' ? 0.65 : 0.9,
    methodology_compatibility: 1, confidence: scenario.variant === 'sparse' ? 0.45 : 0.85,
    aggregation_allowed: true, analysis_allowed: true,
    independence_key: origin, source_origin: origin,
    aggregation_note: 'Fictional fixture; no external provider was queried.',
  };
}

export function buildSyntheticObservations(scenario: Scenario): RawMetricValue[] {
  const output: RawMetricValue[] = [];
  for (const [key, value] of Object.entries(scenario.values)) {
    const metric = key as CanonicalMetricId;
    if (value === undefined) continue;
    output.push(observation(scenario, metric, value, 'sandbox-a'));
    if (scenario.variant === 'sparse') continue;
    const second = scenario.variant === 'conflict' && metric === 'headshot_percentage' ? 85 : value;
    output.push(observation(scenario, metric, second, 'sandbox-b'));
    if (scenario.variant === 'conflict' && metric === 'headshot_percentage') {
      output.push(observation(scenario, metric, value, 'sandbox-relay'));
    }
  }
  return output;
}
