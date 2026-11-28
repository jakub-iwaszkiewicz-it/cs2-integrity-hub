import { safeProviderFetch } from './http-safety';
// csst.at public profile adapter.
// Uses the publicly visible profile page only. No login, CAPTCHA bypass, or private endpoint access.
// Important: the advanced telemetry block on csst.at can mirror Leetify-origin data. Those observations
// are tagged with independence_key="leetify" and excluded from cross-source averaging to prevent double counting.

import { ProviderAdapter, ProviderFetchResult, ProviderIdentityContext } from './types';
import { ProviderHealth, RawMetricValue } from '@/lib/types/player';
import { normalizePercent, normalizeReactionTimeMs } from './utils';

const BASE_URL = 'https://csst.at';

type ParsedField = { label: string; value: number; raw: string };

function decodeHtml(input: string): string {
  return input
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&deg;/gi, '°')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x2F;/gi, '/')
    .replace(/\s+/g, ' ')
    .trim();
}

function extract(text: string, label: string, valuePattern = '[-+]?\\d+(?:[.,]\\d+)?'): ParsedField | null {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = text.match(new RegExp(`${escaped}\\s*(${valuePattern})`, 'i'));
  if (!match) return null;
  const value = Number.parseFloat(match[1].replace(',', '.'));
  return Number.isFinite(value) ? { label, value, raw: match[1] } : null;
}

function metric(
  metricId: RawMetricValue['metric_id'],
  rawName: string,
  rawValue: number,
  normalizedValue: number,
  unit: string,
  now: string,
  scale: { min: number; max: number },
  confidence = 0.84
): RawMetricValue {
  return {
    metric_id: metricId,
    provider: 'csst',
    provider_name: 'csst.at public profile',
    raw_name: rawName,
    raw_value: rawValue,
    raw_scale: scale,
    normalized_value: normalizedValue,
    unit,
    sample_size: null,
    match_window: 'unknown',
    fetched_at: now,
    source_reliability: 0.8,
    methodology_compatibility: 0.94,
    confidence,
    aggregation_allowed: false,
    analysis_allowed: true,
    independence_key: 'leetify',
    source_origin: 'Leetify telemetry mirrored by csst.at',
    aggregation_note: 'csst.at can mirror Leetify-origin telemetry. Kept as a fallback/source trace and excluded from cross-source averaging to avoid counting the same underlying measurement twice.',
  };
}

function parseTelemetry(text: string, now: string): { metrics: RawMetricValue[]; raw: Record<string, unknown> } {
  const metrics: RawMetricValue[] = [];
  const raw: Record<string, unknown> = {};
  const add = (field: ParsedField | null, builder: (field: ParsedField) => RawMetricValue) => {
    if (!field) return;
    raw[field.label] = field.raw;
    metrics.push(builder(field));
  };

  add(extract(text, 'Aim'), (f) => metric('aim_score', 'csst.at Aim', f.value, f.value, 'score_0_100', now, { min: 0, max: 100 }));
  add(extract(text, 'Utility'), (f) => metric('utility_score', 'csst.at Utility', f.value, f.value, 'score_0_100', now, { min: 0, max: 100 }));
  add(extract(text, 'Position'), (f) => metric('positioning_score', 'csst.at Position', f.value, f.value, 'score_0_100', now, { min: 0, max: 100 }));
  add(extract(text, 'Clutch'), (f) => metric('clutch_rating', 'csst.at Clutch', f.value, f.value, 'rating', now, { min: -20, max: 20 }));
  add(extract(text, 'Opening'), (f) => metric('opening_rating', 'csst.at Opening', f.value, f.value, 'rating', now, { min: -20, max: 20 }));
  add(extract(text, 'KD'), (f) => metric('kd_ratio', 'csst.at K/D', f.value, f.value, 'ratio', now, { min: 0, max: 4 }));
  add(extract(text, 'Rating'), (f) => metric('leetify_rating', 'csst.at Rating', f.value, f.value, 'rating', now, { min: -20, max: 20 }));
  add(extract(text, 'HS kills'), (f) => metric('headshot_percentage', 'csst.at HS kills', f.value, f.value, '%', now, { min: 0, max: 100 }));
  add(extract(text, 'Preaim'), (f) => metric('crosshair_placement', 'csst.at Preaim', f.value, f.value, '°', now, { min: 0, max: 30 }));
  add(extract(text, 'Time to DMG', '[-+]?\\d+(?:[.,]\\d+)?(?:ms)?'), (f) => {
    const ms = normalizeReactionTimeMs(f.value);
    return metric('time_to_damage_ms', 'csst.at Time to DMG', f.value, ms, 'ms', now, { min: 0, max: 1200 });
  });
  add(extract(text, 'Accuracy'), (f) => metric('accuracy_percentage', 'csst.at Accuracy', f.value, normalizePercent(f.value), '%', now, { min: 0, max: 100 }));
  add(extract(text, 'Counter-strafe'), (f) => metric('counter_strafing', 'csst.at Counter-strafe', f.value, normalizePercent(f.value), '%', now, { min: 0, max: 100 }));
  add(extract(text, 'KAST'), (f) => metric('kast_percentage', 'csst.at KAST', f.value, normalizePercent(f.value), '%', now, { min: 0, max: 100 }));
  add(extract(text, 'Winrate'), (f) => metric('win_rate', 'csst.at Winrate', f.value, normalizePercent(f.value), '%', now, { min: 0, max: 100 }));

  const he = text.match(/AVG HE DMG\s*([-+]?\d+(?:[.,]\d+)?)/i);
  if (he) {
    const value = Number.parseFloat(he[1].replace(',', '.'));
    if (Number.isFinite(value)) {
      raw['AVG HE DMG'] = he[1];
      metrics.push(metric('he_damage_per_grenade', 'csst.at AVG HE DMG', value, value, 'hp/HE', now, { min: 0, max: 60 }, 0.8));
    }
  }

  return { metrics, raw };
}

export class CSSTProviderAdapter implements ProviderAdapter {
  readonly id = 'csst' as const;
  readonly name = 'csst.at public profile';
  readonly endpoint_url = BASE_URL;
  readonly integration_type = 'PUBLIC_ENDPOINT' as const;
  readonly source_role = 'RELAY' as const;
  readonly requires_auth = false;
  readonly default_reliability = 0.8;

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
      description: 'Best-effort parser for the public csst.at player page. No protected endpoints are used. Mirrored Leetify telemetry is de-duplicated by provenance.',
      endpoint_url: this.endpoint_url,
    };
  }

  async fetchPlayerData(steamId: string, signal?: AbortSignal, identity?: ProviderIdentityContext): Promise<ProviderFetchResult> {
    const start = Date.now();
    const now = new Date().toISOString();
    const profileKey = identity?.steam_vanity || steamId;
    const url = `${BASE_URL}/profile/${encodeURIComponent(profileKey)}`;

    try {
      const response = await safeProviderFetch(url, {
        signal,
        headers: {
          Accept: 'text/html,application/xhtml+xml',
          'User-Agent': 'CS2-Player-Integrity-Hub/0.5 (+public-profile-read)',
        },
      });
      if (response.status === 404) return this.empty(start, now, 404, 'NO_PLAYER_DATA', 'No public csst.at profile was found.');
      if (response.status === 429) return this.empty(start, now, 429, 'NO_PLAYER_DATA', 'csst.at rate limited the public request.', 'RATE_LIMITED');
      if (!response.ok) return this.empty(start, now, response.status, 'NO_PLAYER_DATA', `csst.at returned HTTP ${response.status}.`, 'ERROR');

      const html = await response.text();
      const text = decodeHtml(html);
      const identifiesPlayer = text.includes(steamId) || Boolean(identity?.steam_vanity && profileKey === identity.steam_vanity);
      if (!identifiesPlayer || text.length < 40) return this.empty(start, now, 200, 'NO_PLAYER_DATA', 'The public page did not resolve to the requested player identity.');

      // Parse only the Leetify-origin summary telemetry block. Starting at the attribution marker
      // prevents accidental capture of Steam/Premier or later tracker values with similar labels.
      const leetifyMarker = text.toLowerCase().indexOf('view on leetify');
      let summary = leetifyMarker >= 0 ? text.slice(leetifyMarker) : text;
      const boundaryCandidates = ['Stats from Faceit', 'Faceit account not found', 'cstracker.gg', 'trust', 'Matches'];
      for (const boundary of boundaryCandidates) {
        const idx = summary.toLowerCase().indexOf(boundary.toLowerCase());
        if (idx > 0) summary = summary.slice(0, idx);
      }

      const { metrics, raw } = parseTelemetry(summary, now);
      raw.steam_id = steamId;
      raw.public_profile_url = url;
      raw.provenance_note = 'Advanced telemetry may be mirrored from Leetify and is not treated as an independent source for aggregation.';

      return {
        provider_id: this.id,
        provider_name: this.name,
        status: 'AVAILABLE',
        transport_status: 'CONNECTED',
        player_data_status: metrics.length ? 'DATA_AVAILABLE' : 'PARTIAL_DATA',
        http_status: 200,
        latency_ms: Date.now() - start,
        fetched_at: now,
        raw_profile: { profile_url: url },
        metrics,
        matches: [],
        raw_field_count: Object.keys(raw).length,
        canonical_metric_count: metrics.length,
        raw_payload_sanitized: raw,
        unmapped_fields: [],
        source_role: this.source_role,
      data_coverage: metrics.length / 16,
      };
    } catch (error) {
      const aborted = error instanceof Error && error.name === 'AbortError';
      return this.empty(start, now, aborted ? 408 : 0, 'NO_PLAYER_DATA', 'Failed to read csst.at public profile.', aborted ? 'TIMEOUT' : 'ERROR');
    }
  }

  private empty(
    start: number,
    now: string,
    httpStatus: number,
    playerStatus: ProviderFetchResult['player_data_status'],
    error: string,
    transport: ProviderFetchResult['transport_status'] = 'CONNECTED'
  ): ProviderFetchResult {
    return {
      provider_id: this.id,
      provider_name: this.name,
      status: transport === 'RATE_LIMITED' ? 'RATE_LIMITED' : transport === 'ERROR' || transport === 'TIMEOUT' ? 'ERROR' : 'AVAILABLE',
      transport_status: transport,
      player_data_status: playerStatus,
      http_status: httpStatus || undefined,
      latency_ms: Date.now() - start,
      fetched_at: now,
      raw_profile: { profile_url: `${BASE_URL}/profile` },
      metrics: [],
      matches: [],
      raw_field_count: 0,
      canonical_metric_count: 0,
      raw_payload_sanitized: {},
      unmapped_fields: [],
      error,
      source_role: this.source_role,
      data_coverage: 0,
    };
  }
}
