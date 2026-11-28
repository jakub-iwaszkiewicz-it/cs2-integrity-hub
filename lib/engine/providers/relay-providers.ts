import { ProviderAdapter, ProviderFetchResult, ProviderIdentityContext } from './types';
import {
  CanonicalMetricId,
  ExternalSignal,
  ProviderHealth,
  ProviderId,
  RawMetricValue,
} from '@/lib/types/player';
import {
  extractNumberAfterLabel,
  extractNumberBeforeLabel,
  extractNumberPattern,
  fetchPublicHtml,
  sectionBetween,
  textContainsSteamId,
} from './public-html';
import { normalizePercent, normalizeReactionTimeMs } from './utils';

type MetricSpec = {
  metricId: CanonicalMetricId;
  labels: string[];
  unit: string;
  scale: { min: number; max: number };
  transform?: (value: number) => number;
  compatibility?: number;
  confidence?: number;
  aggregationAllowed?: boolean;
};

function makeRelayMetric(params: {
  provider: ProviderId;
  providerName: string;
  origin: string;
  rawName: string;
  rawValue: number;
  normalizedValue: number;
  metricId: CanonicalMetricId;
  unit: string;
  scale: { min: number; max: number };
  now: string;
  reliability: number;
  compatibility?: number;
  confidence?: number;
  sampleSize?: number | null;
  matchWindow?: RawMetricValue['match_window'];
  aggregationAllowed?: boolean;
}): RawMetricValue {
  const originKey = params.origin.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  return {
    metric_id: params.metricId,
    provider: params.provider,
    provider_name: params.providerName,
    raw_name: params.rawName,
    raw_value: params.rawValue,
    raw_scale: params.scale,
    normalized_value: params.normalizedValue,
    unit: params.unit,
    sample_size: params.sampleSize ?? null,
    match_window: params.matchWindow ?? 'unknown',
    fetched_at: params.now,
    source_reliability: params.reliability,
    methodology_compatibility: params.compatibility ?? 0.9,
    confidence: params.confidence ?? 0.78,
    aggregation_allowed: params.aggregationAllowed ?? originKey !== 'leetify',
    analysis_allowed: true,
    independence_key: originKey,
    source_origin: `${params.origin} via ${params.providerName}`,
    aggregation_note: `Relay observation. Independence key ${originKey} prevents double-counting when the same underlying provider is also available directly or through another relay.`,
  };
}

function addSpecs(
  target: RawMetricValue[],
  raw: Record<string, unknown>,
  text: string,
  specs: MetricSpec[],
  context: {
    provider: ProviderId;
    providerName: string;
    origin: string;
    now: string;
    reliability: number;
    sampleSize?: number | null;
    matchWindow?: RawMetricValue['match_window'];
  }
) {
  for (const spec of specs) {
    const hit = extractNumberAfterLabel(text, spec.labels, { allowPercent: spec.unit === '%' });
    if (!hit) continue;
    const normalized = spec.transform ? spec.transform(hit.value) : hit.value;
    raw[`${context.origin}.${spec.labels[0]}`] = hit.raw;
    target.push(makeRelayMetric({
      provider: context.provider,
      providerName: context.providerName,
      origin: context.origin,
      rawName: `${context.origin} ${hit.label}`,
      rawValue: hit.value,
      normalizedValue: normalized,
      metricId: spec.metricId,
      unit: spec.unit,
      scale: spec.scale,
      now: context.now,
      reliability: context.reliability,
      compatibility: spec.compatibility,
      confidence: spec.confidence,
      sampleSize: context.sampleSize,
      matchWindow: context.matchWindow,
      aggregationAllowed: spec.aggregationAllowed,
    }));
  }
}

const LEETIFY_SPECS: MetricSpec[] = [
  { metricId: 'aim_score', labels: ['Aim'], unit: 'score_0_100', scale: { min: 0, max: 100 } },
  { metricId: 'positioning_score', labels: ['Positioning', 'Position'], unit: 'score_0_100', scale: { min: 0, max: 100 } },
  { metricId: 'utility_score', labels: ['Utility'], unit: 'score_0_100', scale: { min: 0, max: 100 } },
  { metricId: 'clutch_rating', labels: ['Clutch rating', 'Clutch'], unit: 'rating', scale: { min: -20, max: 30 } },
  { metricId: 'opening_rating', labels: ['Openings', 'Opening'], unit: 'rating', scale: { min: -20, max: 20 } },
  { metricId: 'crosshair_placement', labels: ['Preaim', 'Pre-aim'], unit: '°', scale: { min: 0, max: 30 } },
  { metricId: 'reaction_time_ms', labels: ['Reaction time', 'Reaction'], unit: 'ms', scale: { min: 0, max: 1200 }, transform: normalizeReactionTimeMs },
  { metricId: 'time_to_damage_ms', labels: ['Time to DMG', 'Time to damage', 'TTD'], unit: 'ms', scale: { min: 0, max: 1200 }, transform: normalizeReactionTimeMs },
  { metricId: 'spray_control', labels: ['Spray', 'Spray accuracy'], unit: '%', scale: { min: 0, max: 100 }, transform: normalizePercent },
  { metricId: 'head_accuracy_percentage', labels: ['Head acc', 'Head accuracy'], unit: '%', scale: { min: 0, max: 100 }, transform: normalizePercent },
  { metricId: 'counter_strafing', labels: ['C-strafe', 'Counter-strafe', 'Counter strafing'], unit: '%', scale: { min: 0, max: 100 }, transform: normalizePercent },
  { metricId: 'accuracy_percentage', labels: ['Aim accuracy', 'Accuracy'], unit: '%', scale: { min: 0, max: 100 }, transform: normalizePercent },
  { metricId: 'win_rate', labels: ['Win rate', 'Winrate'], unit: '%', scale: { min: 0, max: 100 }, transform: normalizePercent },
];

const FACEIT_SPECS: MetricSpec[] = [
  { metricId: 'adr', labels: ['ADR'], unit: 'hp/rnd', scale: { min: 0, max: 200 } },
  { metricId: 'kd_ratio', labels: ['K/D', 'KD'], unit: 'ratio', scale: { min: 0, max: 4 } },
  { metricId: 'headshot_percentage', labels: ['HS%', 'HS'], unit: '%', scale: { min: 0, max: 100 }, transform: normalizePercent },
  { metricId: 'win_rate', labels: ['Win%', 'Winrate', 'Win rate'], unit: '%', scale: { min: 0, max: 100 }, transform: normalizePercent },
  { metricId: 'kast_percentage', labels: ['KAST'], unit: '%', scale: { min: 0, max: 100 }, transform: normalizePercent },
];

const CSSTATS_SPECS: MetricSpec[] = [
  { metricId: 'kd_ratio', labels: ['K/D', 'KD'], unit: 'ratio', scale: { min: 0, max: 4 } },
  { metricId: 'adr', labels: ['ADR'], unit: 'hp/rnd', scale: { min: 0, max: 200 } },
  { metricId: 'win_rate', labels: ['Winrate', 'Win rate'], unit: '%', scale: { min: 0, max: 100 }, transform: normalizePercent },
  { metricId: 'headshot_percentage', labels: ['HS', 'HS%'], unit: '%', scale: { min: 0, max: 100 }, transform: normalizePercent },
  { metricId: 'rating', labels: ['HLTV 1.0', 'HLTV rating'], unit: 'rating', scale: { min: 0, max: 3 }, compatibility: 0.8, aggregationAllowed: false },
];

const CSTRACKER_SPECS: MetricSpec[] = [
  { metricId: 'time_to_damage_ms', labels: ['Time to DMG', 'Time to damage'], unit: 'ms', scale: { min: 0, max: 1200 }, transform: normalizeReactionTimeMs },
  { metricId: 'crosshair_placement', labels: ['Preaim', 'Pre-aim'], unit: '°', scale: { min: 0, max: 30 } },
  { metricId: 'kd_ratio', labels: ['K/D', 'KD'], unit: 'ratio', scale: { min: 0, max: 4 } },
  { metricId: 'accuracy_percentage', labels: ['Accuracy'], unit: '%', scale: { min: 0, max: 100 }, transform: normalizePercent },
  { metricId: 'adr', labels: ['ADR'], unit: 'hp/rnd', scale: { min: 0, max: 200 } },
  { metricId: 'rating', labels: ['HLTV 2.0'], unit: 'rating', scale: { min: 0, max: 3 }, compatibility: 0.88, aggregationAllowed: false },
];

const SCOPE_SPECS: MetricSpec[] = [
  { metricId: 'rating', labels: ['Rating 2.1', 'Rating'], unit: 'rating', scale: { min: 0, max: 3 }, compatibility: 0.9, aggregationAllowed: false },
  { metricId: 'kd_ratio', labels: ['K/D', 'KD'], unit: 'ratio', scale: { min: 0, max: 4 } },
  { metricId: 'adr', labels: ['ADR'], unit: 'hp/rnd', scale: { min: 0, max: 200 } },
  { metricId: 'kast_percentage', labels: ['KAST'], unit: '%', scale: { min: 0, max: 100 }, transform: normalizePercent },
  { metricId: 'win_rate', labels: ['Winrate', 'Win rate'], unit: '%', scale: { min: 0, max: 100 }, transform: normalizePercent },
  { metricId: 'aim_score', labels: ['Aim'], unit: 'score_0_100', scale: { min: 0, max: 100 }, compatibility: 0.82, aggregationAllowed: false },
  { metricId: 'utility_score', labels: ['Utility'], unit: 'score_0_100', scale: { min: 0, max: 100 }, compatibility: 0.82, aggregationAllowed: false },
  { metricId: 'trade_kill_rate', labels: ['Trade'], unit: '%', scale: { min: 0, max: 100 }, transform: normalizePercent, compatibility: 0.8 },
];

abstract class PublicRelayProvider implements ProviderAdapter {
  abstract readonly id: ProviderId;
  abstract readonly name: string;
  abstract readonly endpoint_url: string;
  readonly integration_type = 'PUBLIC_RELAY' as const;
  readonly source_role = 'RELAY' as const;
  readonly requires_auth = false;
  abstract readonly default_reliability: number;
  abstract candidateUrls(steamId: string, identity?: ProviderIdentityContext): string[];
  abstract parse(text: string, steamId: string, now: string, url: string): {
    metrics: RawMetricValue[];
    raw: Record<string, unknown>;
    rawProfile?: Record<string, unknown>;
  };

  isConfigured(): boolean { return true; }

  async healthCheck(): Promise<ProviderHealth> {
    return {
      id: this.id,
      name: this.name,
      status: 'AVAILABLE',
      transport_status: 'NOT_TESTED',
      player_data_status: 'NOT_SUPPORTED',
      integration_type: this.integration_type,
      source_role: this.source_role,
      requires_auth: false,
      is_configured: true,
      latency_ms: 0,
      last_fetched_at: null,
      last_error: null,
      reliability_score: this.default_reliability,
      description: 'Public-profile relay. Only publicly rendered HTML is fetched. No login, CAPTCHA, anti-bot bypass, or private endpoint is used. Lineage de-duplicates upstream sources.',
      endpoint_url: this.endpoint_url,
      raw_field_count: 0,
      canonical_metric_count: 0,
      unmapped_fields: [],
    };
  }

  async fetchPlayerData(steamId: string, signal?: AbortSignal, identity?: ProviderIdentityContext): Promise<ProviderFetchResult> {
    const start = Date.now();
    const now = new Date().toISOString();
    const urls = this.candidateUrls(steamId, identity);
    const fetched = await fetchPublicHtml(urls, signal);

    if (!fetched.ok) {
      const blocked = fetched.blocked;
      return {
        provider_id: this.id,
        provider_name: this.name,
        status: fetched.status === 429 ? 'RATE_LIMITED' : blocked ? 'PARTIAL' : 'UNAVAILABLE',
        transport_status: fetched.status === 429 ? 'RATE_LIMITED' : blocked ? 'AUTH_REQUIRED' : fetched.status > 0 ? 'CONNECTED' : 'ERROR',
        player_data_status: blocked ? 'NOT_SUPPORTED' : 'NO_PLAYER_DATA',
        http_status: fetched.status || undefined,
        latency_ms: Date.now() - start,
        fetched_at: now,
        raw_profile: { profile_url: fetched.url || urls[0] },
        metrics: [],
        matches: [],
        raw_field_count: 0,
        canonical_metric_count: 0,
        raw_payload_sanitized: blocked ? { blocked: true, reason: fetched.blocked_reason } : {},
        unmapped_fields: [],
        error: blocked
          ? `Public page requires human/browser verification (${fetched.blocked_reason ?? 'access control'}). The hub does not bypass it.`
          : fetched.status === 404
            ? 'No public player page was found for this SteamID64.'
            : `Public profile fetch returned HTTP ${fetched.status || 'network error'}.`,
        source_role: this.source_role,
        data_coverage: 0,
      };
    }

    const parsed = this.parse(fetched.text, steamId, now, fetched.url);
    const substantiveRawKeys = Object.keys(parsed.raw).filter((key) => key !== 'profile_url' && key !== 'external_signals');
    const externalSignals = Array.isArray(parsed.rawProfile?.external_signals) ? parsed.rawProfile?.external_signals : [];
    const identifiesPlayer = textContainsSteamId(fetched.text, steamId);
    const hasData = parsed.metrics.length > 0 || substantiveRawKeys.length > 0 || externalSignals.length > 0;
    return {
      provider_id: this.id,
      provider_name: this.name,
      status: hasData ? 'AVAILABLE' : 'PARTIAL',
      transport_status: 'CONNECTED',
      player_data_status: hasData ? (parsed.metrics.length ? 'DATA_AVAILABLE' : 'PARTIAL_DATA') : identifiesPlayer ? 'PARTIAL_DATA' : 'NO_PLAYER_DATA',
      http_status: fetched.status,
      latency_ms: Date.now() - start,
      fetched_at: now,
      raw_profile: {
        profile_url: fetched.url,
        ...(parsed.rawProfile ?? {}),
      },
      metrics: parsed.metrics,
      matches: [],
      raw_field_count: substantiveRawKeys.length,
      canonical_metric_count: parsed.metrics.length,
      raw_payload_sanitized: parsed.raw,
      unmapped_fields: [],
      error: hasData ? undefined : 'Public page loaded, but no stable player-specific fields were parsed.',
      source_role: this.source_role,
      data_coverage: Math.min(1, parsed.metrics.length / 14),
    };
  }
}

export class ReportedProviderAdapter extends PublicRelayProvider {
  readonly id = 'reported' as const;
  readonly name = 'reported.gg public profile';
  readonly endpoint_url = 'https://reported.gg';
  readonly default_reliability = 0.78;
  candidateUrls(steamId: string) { return [`https://reported.gg/profile/${steamId}`, `https://www.reported.gg/profile/${steamId}`]; }

  parse(text: string, _steamId: string, now: string, url: string) {
    const metrics: RawMetricValue[] = [];
    const raw: Record<string, unknown> = { profile_url: url };
    const leetify = sectionBetween(text, ['## Leetify', 'Leetify'], ['## CS Stats', 'CS Stats']);
    const csstats = sectionBetween(text, ['## CS Stats', 'CS Stats'], ['## CS Tracker', 'CS Tracker']);
    const cstracker = sectionBetween(text, ['## CS Tracker', 'CS Tracker'], ['## Scope.gg', 'Scope.gg']);
    const scope = sectionBetween(text, ['## Scope.gg', 'Scope.gg'], ['add e before', 'Footer']);
    const faceit = sectionBetween(text, ['## FACEIT', 'FACEIT'], ['## Leetify', 'Leetify']);

    addSpecs(metrics, raw, leetify, LEETIFY_SPECS, { provider: this.id, providerName: this.name, origin: 'Leetify', now, reliability: this.default_reliability });
    addSpecs(metrics, raw, csstats, CSSTATS_SPECS, { provider: this.id, providerName: this.name, origin: 'CSStats', now, reliability: this.default_reliability });
    addSpecs(metrics, raw, cstracker, CSTRACKER_SPECS, { provider: this.id, providerName: this.name, origin: 'CSTracker', now, reliability: this.default_reliability });
    addSpecs(metrics, raw, scope, SCOPE_SPECS, { provider: this.id, providerName: this.name, origin: 'Scope', now, reliability: this.default_reliability });
    addSpecs(metrics, raw, faceit, FACEIT_SPECS, { provider: this.id, providerName: this.name, origin: 'Faceit', now, reliability: this.default_reliability });

    const steamLevel = extractNumberAfterLabel(text, ['Steam level']);
    const cs2Hours = extractNumberPattern(text, /CS2 playtime\s*([\d,.]+)\s*h/i);
    const premier = extractNumberPattern(text, /(?:Premier|S\d)\s*([\d,]{4,6})/i);
    if (steamLevel) raw['Steam level'] = steamLevel.raw;
    if (cs2Hours) raw['CS2 playtime'] = cs2Hours.raw;
    if (premier) raw['Premier'] = premier.raw;

    const trust = extractNumberPattern(cstracker, /Trust\s*([\d,.]+)\s*%/i);
    const externalSignals: ExternalSignal[] = [];
    if (trust) externalSignals.push({
      provider: this.id,
      provider_name: this.name,
      label: 'CS Tracker Trust (relayed)',
      value: trust.value,
      unit: '%',
      confidence: 0.68,
      source_url: url,
      disclaimer: 'Third-party trust-style score relayed by reported.gg. It is not Valve Trust Factor and not proof of cheating.',
      observed_at: now,
    });

    return {
      metrics,
      raw: { ...raw, external_signals: externalSignals },
      rawProfile: {
        steam_level: steamLevel?.value,
        cs2_hours: cs2Hours?.value,
        premier_rating: premier?.value,
        external_signals: externalSignals,
      },
    };
  }
}

export class ProfilePeekProviderAdapter extends PublicRelayProvider {
  readonly id = 'profilepeek' as const;
  readonly name = 'Profile-Peek public profile';
  readonly endpoint_url = 'https://profile-peek.com';
  readonly default_reliability = 0.78;
  candidateUrls(steamId: string, identity?: ProviderIdentityContext) {
    const vanity = identity?.steam_vanity;
    return [
      ...(vanity ? [`https://profile-peek.com/id/${encodeURIComponent(vanity)}/`] : []),
      `https://profile-peek.com/profiles/${steamId}`,
    ];
  }

  parse(text: string, _steamId: string, now: string, url: string) {
    const metrics: RawMetricValue[] = [];
    const raw: Record<string, unknown> = { profile_url: url };
    const leetify = sectionBetween(text, ['Performance Stats', 'Leetify'], ['Faceit (Last 20 matches)', 'Faceit']);
    const faceit = sectionBetween(text, ['Faceit (Last 20 matches)', 'Faceit'], ['Heuristic check', 'Footer']);

    const addBefore = (
      section: string,
      labels: string[],
      metricId: CanonicalMetricId,
      origin: string,
      unit: string,
      scale: { min: number; max: number },
      transform: (value: number) => number = (value) => value,
      sampleSize: number | null = null,
      matchWindow: RawMetricValue['match_window'] = 'unknown'
    ) => {
      const hit = extractNumberBeforeLabel(section, labels);
      if (!hit) return;
      raw[`${origin}.${labels[0]}`] = hit.raw;
      metrics.push(makeRelayMetric({
        provider: this.id,
        providerName: this.name,
        origin,
        rawName: `${origin} ${hit.label}`,
        rawValue: hit.value,
        normalizedValue: transform(hit.value),
        metricId,
        unit,
        scale,
        now,
        reliability: this.default_reliability,
        sampleSize,
        matchWindow,
      }));
    };

    // Profile-Peek currently renders many cards as "value -> label" in document order.
    // Support that order explicitly rather than guessing values from neighboring cards.
    addBefore(leetify, ['Aim'], 'aim_score', 'Leetify', 'score_0_100', { min: 0, max: 100 }, (v) => v);
    addBefore(leetify, ['Positioning'], 'positioning_score', 'Leetify', 'score_0_100', { min: 0, max: 100 }, (v) => v);
    addBefore(leetify, ['Utility'], 'utility_score', 'Leetify', 'score_0_100', { min: 0, max: 100 }, (v) => v);
    addBefore(leetify, ['Clutch'], 'clutch_rating', 'Leetify', 'rating', { min: -20, max: 30 }, (v) => v);
    addBefore(leetify, ['Openings'], 'opening_rating', 'Leetify', 'rating', { min: -20, max: 20 }, (v) => v);
    addBefore(leetify, ['Preaim'], 'crosshair_placement', 'Leetify', '°', { min: 0, max: 30 }, (v) => v);
    addBefore(leetify, ['Reaction'], 'reaction_time_ms', 'Leetify', 'ms', { min: 0, max: 1200 }, normalizeReactionTimeMs);
    addBefore(leetify, ['Spray'], 'spray_control', 'Leetify', '%', { min: 0, max: 100 }, normalizePercent);
    addBefore(leetify, ['Head acc'], 'head_accuracy_percentage', 'Leetify', '%', { min: 0, max: 100 }, normalizePercent);
    addBefore(leetify, ['C-strafe'], 'counter_strafing', 'Leetify', '%', { min: 0, max: 100 }, normalizePercent);

    addBefore(faceit, ['ADR'], 'adr', 'Faceit', 'hp/rnd', { min: 0, max: 200 }, (v) => v, 20, 'last_20');
    addBefore(faceit, ['K/D'], 'kd_ratio', 'Faceit', 'ratio', { min: 0, max: 4 }, (v) => v, 20, 'last_20');
    addBefore(faceit, ['Win%'], 'win_rate', 'Faceit', '%', { min: 0, max: 100 }, normalizePercent, 20, 'last_20');
    addBefore(faceit, ['HS%'], 'headshot_percentage', 'Faceit', '%', { min: 0, max: 100 }, normalizePercent, 20, 'last_20');

    // Fallback for layouts that render label -> value instead.
    if (!metrics.some((m) => m.independence_key === 'leetify')) {
      addSpecs(metrics, raw, leetify, LEETIFY_SPECS, { provider: this.id, providerName: this.name, origin: 'Leetify', now, reliability: this.default_reliability, matchWindow: 'recent_season' });
    }
    if (!metrics.some((m) => m.independence_key === 'faceit')) {
      addSpecs(metrics, raw, faceit, FACEIT_SPECS, { provider: this.id, providerName: this.name, origin: 'Faceit', now, reliability: this.default_reliability, sampleSize: 20, matchWindow: 'last_20' });
    }

    const heuristic = text.match(/Heuristic check\s+([^▼]+?)(?=Account & Hours|Performance Stats|$)/i)?.[1]?.trim();
    const hours = extractNumberPattern(text, /Hours played\s*([\d,.]+)/i) ?? extractNumberPattern(text, /([\d,.]+)\s*Hours played/i);
    const faceitMatches = extractNumberPattern(text, /Faceit matches\s*([\d,.]+)/i) ?? extractNumberPattern(text, /([\d,.]+)\s*Faceit matches/i);
    if (heuristic) raw['Heuristic check'] = heuristic;
    if (hours) raw['Hours played'] = hours.raw;
    if (faceitMatches) raw['Faceit matches'] = faceitMatches.raw;

    const externalSignals: ExternalSignal[] = heuristic ? [{
      provider: this.id,
      provider_name: this.name,
      label: 'Profile-Peek heuristic',
      value: heuristic,
      confidence: 0.5,
      source_url: url,
      disclaimer: 'Profile-Peek explicitly describes this heuristic as a guess, not a conviction. It is kept as context only.',
      observed_at: now,
    }] : [];

    return { metrics, raw: { ...raw, external_signals: externalSignals }, rawProfile: { cs2_hours: hours?.value, total_matches: faceitMatches?.value, external_signals: externalSignals } };
  }
}

export class CSNinjaProviderAdapter extends PublicRelayProvider {
  readonly id = 'csninja' as const;
  readonly name = 'cs.ninja public profile';
  readonly endpoint_url = 'https://cs.ninja';
  readonly default_reliability = 0.82;
  candidateUrls(steamId: string) { return [`https://cs.ninja/player/${steamId}`]; }

  parse(text: string, _steamId: string, now: string, url: string) {
    const metrics: RawMetricValue[] = [];
    const raw: Record<string, unknown> = { profile_url: url };
    const stats = sectionBetween(text, ['Performance at a glance', 'Stats overview'], ['Trust score', 'Inventory highlights', 'Ban records']);

    const push = (
      hit: { value: number; raw: string } | null,
      metricId: CanonicalMetricId,
      rawName: string,
      unit: string,
      scale: { min: number; max: number },
      transform: (value: number) => number = (value) => value
    ) => {
      if (!hit) return;
      raw[`Leetify.${rawName}`] = hit.raw;
      metrics.push(makeRelayMetric({
        provider: this.id,
        providerName: this.name,
        origin: 'Leetify',
        rawName,
        rawValue: hit.value,
        normalizedValue: transform(hit.value),
        metricId,
        unit,
        scale,
        now,
        reliability: this.default_reliability,
        sampleSize: 30,
        matchWindow: 'last_30',
      }));
    };

    push(extractNumberPattern(stats, /Win rate\s*([\d,.]+)\s*%/i), 'win_rate', 'Win rate', '%', { min: 0, max: 100 }, normalizePercent);
    push(extractNumberPattern(stats, /K\/D(?: ratio)?\s*([\d,.]+)/i), 'kd_ratio', 'K/D ratio', 'ratio', { min: 0, max: 4 });
    push(extractNumberPattern(stats, /ADR\s*([\d,.]+)/i), 'adr', 'ADR', 'hp/rnd', { min: 0, max: 200 });
    push(extractNumberPattern(stats, /Time to damage\s*([\d,.]+)\s*ms/i), 'time_to_damage_ms', 'Time to damage', 'ms', { min: 0, max: 1200 }, normalizeReactionTimeMs);
    push(extractNumberPattern(stats, /Preaim\s*([\d,.]+)\s*°/i), 'crosshair_placement', 'Preaim', '°', { min: 0, max: 30 });
    push(extractNumberPattern(stats, /Aim accuracy\s*([\d,.]+)\s*%/i), 'accuracy_percentage', 'Aim accuracy', '%', { min: 0, max: 100 }, normalizePercent);
    push(extractNumberPattern(stats, /Head accuracy\s*([\d,.]+)\s*%/i), 'head_accuracy_percentage', 'Head accuracy', '%', { min: 0, max: 100 }, normalizePercent);

    push(extractNumberPattern(text, /(?:^|\s)Aim\s*([\d,.]+)\s*\/\s*100/i), 'aim_score', 'Aim score', 'score_0_100', { min: 0, max: 100 });
    push(extractNumberPattern(text, /(?:^|\s)Utility\s*([\d,.]+)\s*\/\s*100/i), 'utility_score', 'Utility score', 'score_0_100', { min: 0, max: 100 });
    push(extractNumberPattern(text, /(?:^|\s)Positioning\s*([\d,.]+)\s*\/\s*100/i), 'positioning_score', 'Positioning score', 'score_0_100', { min: 0, max: 100 });
    push(extractNumberPattern(text, /Clutch rating\s*([-+]?\d[\d,.]*)/i), 'clutch_rating', 'Clutch rating', 'rating', { min: -20, max: 30 });

    const trust = extractNumberPattern(text, /Trust score(?:\s+v\d+)?\s*([\d,.]+)\s*\/\s*100/i);
    const confidence = extractNumberPattern(text, /(?:High|Moderate|Low) confidence\s*([\d,.]+)\s*%\s*evidence/i);
    const externalSignals: ExternalSignal[] = [];
    if (trust) externalSignals.push({
      provider: this.id,
      provider_name: this.name,
      label: 'cs.ninja experimental trust score',
      value: trust.value,
      unit: '/100',
      confidence: confidence ? Math.min(1, confidence.value / 100) : 0.6,
      source_url: url,
      disclaimer: 'Experimental third-party score. cs.ninja states that it is not Valve Trust Factor and does not prove cheating.',
      observed_at: now,
    });
    if (trust) raw['Trust score'] = trust.raw;
    if (confidence) raw['Evidence coverage'] = confidence.raw;

    return { metrics, raw: { ...raw, external_signals: externalSignals }, rawProfile: { external_signals: externalSignals } };
  }
}

export class CSCheckProviderAdapter extends PublicRelayProvider {
  readonly id = 'cscheck' as const;
  readonly name = 'CSCheck public profile';
  readonly endpoint_url = 'https://cscheck.in';
  readonly default_reliability = 0.76;
  candidateUrls(steamId: string) { return [`https://cscheck.in/player/${steamId}`, `https://cscheck.in/profile/${steamId}`]; }

  parse(text: string, _steamId: string, now: string, url: string) {
    const metrics: RawMetricValue[] = [];
    const raw: Record<string, unknown> = { profile_url: url };
    const leetify = sectionBetween(text, ['Leetify'], ['FACEIT', 'Faceit']);
    const faceit = sectionBetween(text, ['FACEIT', 'Faceit'], ['Play Pattern', 'CSCheck Analysis', 'Community']);
    const patterns = sectionBetween(text, ['Play Pattern Analysis', 'Play Pattern'], ['Footer', 'Community']);
    addSpecs(metrics, raw, leetify || text, LEETIFY_SPECS, { provider: this.id, providerName: this.name, origin: 'Leetify', now, reliability: this.default_reliability });
    addSpecs(metrics, raw, faceit, FACEIT_SPECS, { provider: this.id, providerName: this.name, origin: 'Faceit', now, reliability: this.default_reliability });

    const opening = extractNumberAfterLabel(patterns, ['Opening Duel Success', 'Opening duel win rate'], { allowPercent: true });
    if (opening) {
      raw['CSCheck.Opening Duel Success'] = opening.raw;
      metrics.push(makeRelayMetric({ provider: this.id, providerName: this.name, origin: 'CSCheck', rawName: 'Opening Duel Success', rawValue: opening.value, normalizedValue: normalizePercent(opening.value), metricId: 'opening_duel_win_rate', unit: '%', scale: { min: 0, max: 100 }, now, reliability: this.default_reliability, compatibility: 0.82 }));
    }
    const clutchRating = extractNumberAfterLabel(patterns, ['Clutch Rating']);
    if (clutchRating) {
      raw['CSCheck.Clutch Rating'] = clutchRating.raw;
      metrics.push(makeRelayMetric({ provider: this.id, providerName: this.name, origin: 'CSCheck', rawName: 'Clutch Rating', rawValue: clutchRating.value, normalizedValue: clutchRating.value, metricId: 'clutch_rating', unit: 'rating', scale: { min: -30, max: 30 }, now, reliability: this.default_reliability, compatibility: 0.75, aggregationAllowed: false }));
    }
    const trade = extractNumberAfterLabel(patterns, ['Trade Kill Ratio'], { allowPercent: true });
    if (trade) {
      raw['CSCheck.Trade Kill Ratio'] = trade.raw;
      metrics.push(makeRelayMetric({ provider: this.id, providerName: this.name, origin: 'CSCheck', rawName: 'Trade Kill Ratio', rawValue: trade.value, normalizedValue: normalizePercent(trade.value), metricId: 'trade_kill_rate', unit: '%', scale: { min: 0, max: 100 }, now, reliability: this.default_reliability, compatibility: 0.8 }));
    }

    const toxicity = extractNumberPattern(text, /Toxicity(?:\s+Score)?\s*([\d,.]+)\s*%?/i);
    const analysis = extractNumberPattern(text, /CSCheck Analysis[^\d]{0,30}([\d,.]+)\s*(?:%|\/\s*100)?/i);
    const externalSignals: ExternalSignal[] = [];
    if (toxicity) externalSignals.push({ provider: this.id, provider_name: this.name, label: 'CSCheck toxicity', value: toxicity.value, unit: '/100', confidence: 0.55, source_url: url, disclaimer: 'Community/third-party reputation signal. Not an official misconduct finding.', observed_at: now });
    if (analysis) externalSignals.push({ provider: this.id, provider_name: this.name, label: 'CSCheck analysis score', value: analysis.value, unit: '%', confidence: 0.55, source_url: url, disclaimer: 'Third-party heuristic score. It is contextual evidence only, not proof of cheating.', observed_at: now });
    const premier = extractNumberPattern(text, /Premier\s*([\d,]{4,6})/i);
    const faceitElo = extractNumberPattern(text, /ELO:\s*([\d,.]+)/i);
    const faceitMatches = extractNumberPattern(faceit, /Matches\s*([\d,.]+)/i);
    return { metrics, raw: { ...raw, external_signals: externalSignals, premier_rating: premier?.value, faceit_elo: faceitElo?.value }, rawProfile: { premier_rating: premier?.value, faceit_elo: faceitElo?.value, total_matches: faceitMatches?.value, external_signals: externalSignals } };
  }
}

export class CSWatchProviderAdapter extends PublicRelayProvider {
  readonly id = 'cswatch' as const;
  readonly name = 'CSWatch public profile';
  readonly endpoint_url = 'https://cswat.ch';
  readonly default_reliability = 0.8;
  candidateUrls(steamId: string) { return [`https://cswat.ch/stats/${steamId}`, `https://cswat.ch/player/${steamId}`, `https://cswat.ch/profile/${steamId}`]; }

  parse(text: string, _steamId: string, now: string, url: string) {
    const metrics: RawMetricValue[] = [];
    const raw: Record<string, unknown> = { profile_url: url };
    const leetify = sectionBetween(text, ['Leetify'], ['Scope.gg', 'FACEIT', 'Faceit']);
    const scope = sectionBetween(text, ['Scope.gg'], ['FACEIT', 'Faceit', 'Steam']);
    const faceit = sectionBetween(text, ['FACEIT CS2', 'FACEIT', 'Faceit'], ['Leetify', 'Scope.gg', 'Steam', 'CS2 Stats']);
    addSpecs(metrics, raw, leetify, LEETIFY_SPECS, { provider: this.id, providerName: this.name, origin: 'Leetify', now, reliability: this.default_reliability });
    addSpecs(metrics, raw, scope, SCOPE_SPECS, { provider: this.id, providerName: this.name, origin: 'Scope', now, reliability: this.default_reliability });
    addSpecs(metrics, raw, faceit, FACEIT_SPECS, { provider: this.id, providerName: this.name, origin: 'Faceit', now, reliability: this.default_reliability });

    // Current CSWatch layout exposes several FACEIT values as plain prose rather than label/value cards.
    const kd = extractNumberPattern(text, /Kills\s*\/\s*Death\s*([\d,.]+)/i);
    const win = extractNumberPattern(text, /Winrate\s*([\d,.]+)\s*%/i);
    const matches = extractNumberPattern(text, /Matches\s*([\d,.]+)/i);
    const elo = extractNumberPattern(text, /([\d,.]+)\s*ELO\s*·\s*Level\s*\d+/i);
    const hours = extractNumberPattern(text, /Total playtime\s*([\d,.]+)h/i);
    const kpr = extractNumberPattern(text, /Kills\s*\/\s*round\s*([\d,.]+)/i);
    if (kd && !metrics.some((m) => m.metric_id === 'kd_ratio' && m.independence_key === 'faceit')) {
      metrics.push(makeRelayMetric({ provider: this.id, providerName: this.name, origin: 'Faceit', rawName: 'Kills / Death', rawValue: kd.value, normalizedValue: kd.value, metricId: 'kd_ratio', unit: 'ratio', scale: { min: 0, max: 4 }, now, reliability: this.default_reliability, sampleSize: matches?.value ?? null, matchWindow: 'lifetime' }));
    }
    if (win && !metrics.some((m) => m.metric_id === 'win_rate' && m.independence_key === 'faceit')) {
      metrics.push(makeRelayMetric({ provider: this.id, providerName: this.name, origin: 'Faceit', rawName: 'Winrate', rawValue: win.value, normalizedValue: normalizePercent(win.value), metricId: 'win_rate', unit: '%', scale: { min: 0, max: 100 }, now, reliability: this.default_reliability, sampleSize: matches?.value ?? null, matchWindow: 'lifetime' }));
    }
    Object.assign(raw, { faceit_kd: kd?.value, faceit_winrate: win?.value, faceit_matches: matches?.value, faceit_elo: elo?.value, kills_per_round: kpr?.value, cs2_hours: hours?.value });
    return { metrics, raw, rawProfile: { faceit_elo: elo?.value, total_matches: matches?.value, cs2_hours: hours?.value } };
  }
}

export class ZeroStrikeProviderAdapter extends PublicRelayProvider {
  readonly id = 'zerostrike' as const;
  readonly name = 'ZeroStrike public profile';
  readonly endpoint_url = 'https://zerostrike.lol';
  readonly default_reliability = 0.8;
  candidateUrls(steamId: string) { return [`https://zerostrike.lol/player/${steamId}`]; }

  parse(text: string, _steamId: string, now: string, url: string) {
    const metrics: RawMetricValue[] = [];
    const raw: Record<string, unknown> = { profile_url: url };
    const strikes = extractNumberPattern(text, /(\d+)\s+strikes\b/i);
    const steamLevel = extractNumberAfterLabel(text, ['Steam level']);
    const hours = extractNumberPattern(text, /CS2 hours\s*([\d,.]+)/i);
    const accountYears = extractNumberPattern(text, /Account age\s*([\d,.]+)\s*years/i);
    const vacClean = /Steam bans\s+no VAC or game bans/i.test(text);
    const aimUnavailable = /Aim\s+no imported matches yet/i.test(text);

    if (strikes) raw.strikes = strikes.value;
    if (steamLevel) raw.steam_level = steamLevel.value;
    if (hours) raw.cs2_hours = hours.value;
    if (accountYears) raw.account_age_years = accountYears.value;
    raw.vac_game_bans_clean = vacClean;
    raw.aim_unavailable = aimUnavailable;

    const externalSignals: ExternalSignal[] = [];
    if (strikes) externalSignals.push({
      provider: this.id,
      provider_name: this.name,
      label: 'ZeroStrike strikes',
      value: strikes.value,
      unit: 'count',
      confidence: 0.72,
      source_url: url,
      disclaimer: 'ZeroStrike describes strikes as signals, not proof of cheating. Kept as an external integrity signal only.',
      observed_at: now,
    });

    return {
      metrics,
      raw: { ...raw, external_signals: externalSignals },
      rawProfile: {
        steam_level: steamLevel?.value,
        cs2_hours: hours?.value,
        vac_banned: vacClean ? false : undefined,
        external_signals: externalSignals,
      },
    };
  }
}

export class SmurfScannerProviderAdapter extends PublicRelayProvider {
  readonly id = 'smurfscanner' as const;
  readonly name = 'SmurfScanner public report';
  readonly endpoint_url = 'https://smurfscanner.com';
  readonly default_reliability = 0.7;

  candidateUrls(_steamId: string, identity?: ProviderIdentityContext) {
    const nickname = identity?.faceit_nickname?.trim();
    return nickname ? [`https://smurfscanner.com/player/${encodeURIComponent(nickname.toLowerCase())}`] : [];
  }

  async fetchPlayerData(steamId: string, signal?: AbortSignal, identity?: ProviderIdentityContext): Promise<ProviderFetchResult> {
    if (!identity?.faceit_nickname) {
      return {
        provider_id: this.id,
        provider_name: this.name,
        status: 'PARTIAL',
        transport_status: 'NOT_TESTED',
        player_data_status: 'NOT_SUPPORTED',
        latency_ms: 0,
        fetched_at: new Date().toISOString(),
        raw_profile: { profile_url: 'https://smurfscanner.com' },
        metrics: [],
        matches: [],
        raw_field_count: 0,
        canonical_metric_count: 0,
        raw_payload_sanitized: {},
        unmapped_fields: [],
        error: 'A FACEIT nickname is required to build the public SmurfScanner profile URL.',
        source_role: this.source_role,
        data_coverage: 0,
      };
    }
    return super.fetchPlayerData(steamId, signal, identity);
  }

  parse(text: string, _steamId: string, now: string, url: string) {
    const metrics: RawMetricValue[] = [];
    const raw: Record<string, unknown> = { profile_url: url };

    const kd = extractNumberPattern(text, /K\/D\s*(?:Ratio)?\s*([\d,.]+)/i);
    const hs = extractNumberPattern(text, /HS%\s*([\d,.]+)/i);
    const win = extractNumberPattern(text, /Win%\s*([\d,.]+)/i);
    const adr = extractNumberPattern(text, /ADR\s*([\d,.]+)/i);
    const matches = extractNumberPattern(text, /Matches\s*([\d,.]+)/i);
    const elo = extractNumberPattern(text, /ELO\s*([\d,.]+)/i);
    const score = extractNumberPattern(text, /Smurf Score\s*Score:\s*([\d,.]+)/i) ?? extractNumberPattern(text, /Risk Score\s*([\d,.]+)\s*%/i);
    const cs2Hours = extractNumberPattern(text, /CS2 Hours:\s*([\d,.]+)/i);
    const steamLevel = extractNumberPattern(text, /Steam Level:\s*([\d,.]+)/i);

    if (kd) metrics.push(makeRelayMetric({ provider: this.id, providerName: this.name, origin: 'Faceit', rawName: 'K/D Ratio', rawValue: kd.value, normalizedValue: kd.value, metricId: 'kd_ratio', unit: 'ratio', scale: { min: 0, max: 4 }, now, reliability: this.default_reliability, sampleSize: matches?.value ?? null, matchWindow: 'lifetime' }));
    if (hs) metrics.push(makeRelayMetric({ provider: this.id, providerName: this.name, origin: 'Faceit', rawName: 'HS%', rawValue: hs.value, normalizedValue: normalizePercent(hs.value), metricId: 'headshot_percentage', unit: '%', scale: { min: 0, max: 100 }, now, reliability: this.default_reliability, sampleSize: matches?.value ?? null, matchWindow: 'lifetime' }));
    if (win) metrics.push(makeRelayMetric({ provider: this.id, providerName: this.name, origin: 'Faceit', rawName: 'Win%', rawValue: win.value, normalizedValue: normalizePercent(win.value), metricId: 'win_rate', unit: '%', scale: { min: 0, max: 100 }, now, reliability: this.default_reliability, sampleSize: matches?.value ?? null, matchWindow: 'lifetime' }));
    if (adr) metrics.push(makeRelayMetric({ provider: this.id, providerName: this.name, origin: 'Faceit', rawName: 'ADR', rawValue: adr.value, normalizedValue: adr.value, metricId: 'adr', unit: 'hp/rnd', scale: { min: 0, max: 200 }, now, reliability: this.default_reliability, sampleSize: matches?.value ?? null, matchWindow: 'lifetime' }));

    Object.assign(raw, {
      kd_ratio: kd?.value,
      headshot_percentage: hs?.value,
      win_rate: win?.value,
      adr: adr?.value,
      matches: matches?.value,
      faceit_elo: elo?.value,
      smurf_score: score?.value,
      cs2_hours: cs2Hours?.value,
      steam_level: steamLevel?.value,
    });

    const externalSignals: ExternalSignal[] = [];
    if (score) externalSignals.push({
      provider: this.id,
      provider_name: this.name,
      label: 'SmurfScanner risk score',
      value: score.value,
      unit: '%',
      confidence: 0.6,
      source_url: url,
      disclaimer: 'Independent third-party smurf heuristic. It is not proof of intentional smurfing and is not mixed into observed gameplay metrics.',
      observed_at: now,
    });

    return {
      metrics,
      raw: { ...raw, external_signals: externalSignals },
      rawProfile: {
        faceit_elo: elo?.value,
        total_matches: matches?.value,
        cs2_hours: cs2Hours?.value,
        steam_level: steamLevel?.value,
        external_signals: externalSignals,
      },
    };
  }
}
