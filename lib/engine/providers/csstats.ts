import { safeProviderFetch } from './http-safety';
// csstats.gg Provider Adapter
// Best-effort parser for the public player page. It never bypasses authentication,
// Cloudflare, CAPTCHA, or other access controls. Only data visible in the returned
// public HTML is accepted as a real observation.

import { ProviderAdapter, ProviderFetchResult } from './types';
import { ProviderHealth, RawMetricValue } from '@/lib/types/player';

const BASE_URL = 'https://csstats.gg/player';

function htmlToText(input: string): string {
  return input
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x2F;/gi, '/')
    .replace(/&#37;/gi, '%')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const normalized = raw.replace(/\s/g, '').replace(/,/g, '');
  const value = Number.parseFloat(normalized);
  return Number.isFinite(value) ? value : null;
}

function extractNumber(text: string, labels: string[], suffix = ''): { label: string; value: number; raw: string } | null {
  for (const label of labels) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`${escaped}\\s*[:\\-]?\\s*([+-]?\\d+(?:[.,]\\d+)?)\\s*${suffix}`, 'i');
    const match = text.match(pattern);
    if (!match) continue;
    const value = Number.parseFloat(match[1].replace(',', '.'));
    if (Number.isFinite(value)) return { label, value, raw: match[1] };
  }
  return null;
}

function makeMetric(
  metricId: RawMetricValue['metric_id'],
  rawName: string,
  value: number,
  unit: string,
  now: string,
  scale: { min: number; max: number },
  confidence = 0.82
): RawMetricValue {
  return {
    metric_id: metricId,
    provider: 'csstats',
    provider_name: 'csstats.gg',
    raw_name: rawName,
    raw_value: value,
    raw_scale: scale,
    normalized_value: value,
    unit,
    sample_size: null,
    match_window: 'unknown',
    fetched_at: now,
    source_reliability: 0.84,
    methodology_compatibility: 0.92,
    confidence,
    aggregation_allowed: true,
    analysis_allowed: true,
    independence_key: 'csstats',
    source_origin: 'csstats.gg public player page',
  };
}

function parsePublicMetrics(text: string, now: string): { metrics: RawMetricValue[]; raw: Record<string, unknown> } {
  const metrics: RawMetricValue[] = [];
  const raw: Record<string, unknown> = {};

  const add = (
    field: { label: string; value: number; raw: string } | null,
    builder: (field: { label: string; value: number; raw: string }) => RawMetricValue
  ) => {
    if (!field) return;
    raw[field.label] = field.raw;
    metrics.push(builder(field));
  };

  // These mappings are deliberately conservative. csstats.gg sometimes gates the
  // detailed statistics view behind Steam login or a human-verification challenge.
  // If the labels are not present in the public response, no metric is created.
  add(extractNumber(text, ['K/D Ratio', 'K/D', 'KD']), (field) =>
    makeMetric('kd_ratio', field.label, field.value, 'ratio', now, { min: 0, max: 4 })
  );

  add(extractNumber(text, ['ADR', 'Average Damage per Round']), (field) =>
    makeMetric('adr', field.label, field.value, 'hp/round', now, { min: 0, max: 200 })
  );

  add(extractNumber(text, ['KAST'], '%?'), (field) =>
    makeMetric('kast_percentage', field.label, field.value, '%', now, { min: 0, max: 100 })
  );

  add(extractNumber(text, ['HS %', 'HS%', 'Headshot %', 'Headshot Percentage'], '%?'), (field) =>
    makeMetric('headshot_percentage', field.label, field.value, '%', now, { min: 0, max: 100 })
  );

  // Only map a rating if csstats explicitly labels it as HLTV/overall player rating.
  // A generic "Rating" token is intentionally avoided because it can collide with
  // the public Premier rating block.
  add(extractNumber(text, ['HLTV Rating', 'Overall Rating']), (field) =>
    makeMetric('rating', field.label, field.value, 'rating', now, { min: 0, max: 3 }, 0.78)
  );

  return { metrics, raw };
}

function parsePremierRating(text: string): number | undefined {
  // Current public csstats pages expose Premier season metadata even when detailed
  // player stats are auth-gated. Prefer the explicit "Premier Rating" label, then
  // the Current value within the Premier Season block.
  const explicit = text.match(/Premier Rating\s*[:\-]?\s*(\d{1,2}(?:,\d{3})|\d{4,5})/i);
  const explicitValue = parseNumber(explicit?.[1]);
  if (explicitValue !== null && explicitValue > 0 && explicitValue < 100000) return Math.round(explicitValue);

  const season = text.match(/Premier Season[^]{0,600}?\bCurrent\s+(\d{1,2}(?:,\d{3})|\d{4,5})\b/i);
  const seasonValue = parseNumber(season?.[1]);
  if (seasonValue !== null && seasonValue > 0 && seasonValue < 100000) return Math.round(seasonValue);

  return undefined;
}

function detectAccessState(text: string): { authGated: boolean; challenge: boolean; rateLimited: boolean } {
  const lower = text.toLowerCase();
  return {
    authGated: lower.includes('please login to view player stats') || lower.includes('sign in with steam'),
    challenge: lower.includes("confirm you're human") || lower.includes('verify you\'re human') || lower.includes('cloudflare needs to check'),
    rateLimited: lower.includes('too many requests') || lower.includes('rate limited'),
  };
}

export class CSStatsProviderAdapter implements ProviderAdapter {
  readonly id = 'csstats' as const;
  readonly name = 'csstats.gg';
  readonly endpoint_url = BASE_URL;
  readonly integration_type = 'PUBLIC_ENDPOINT' as const;
  readonly source_role = 'DIRECT' as const;
  readonly requires_auth = false;
  readonly default_reliability = 0.84;

  isConfigured(): boolean {
    return true;
  }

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
      description: 'Best-effort public HTML integration. Detailed stats may be unavailable when csstats.gg requires Steam login or human verification; no bypass is attempted.',
      endpoint_url: this.endpoint_url,
    };
  }

  async fetchPlayerData(steamId: string, signal?: AbortSignal): Promise<ProviderFetchResult> {
    const start = Date.now();
    const now = new Date().toISOString();
    const profileUrl = `${BASE_URL}/${encodeURIComponent(steamId)}`;

    try {
      const response = await safeProviderFetch(profileUrl, {
        headers: {
          'User-Agent': 'CS2-Player-Integrity-Hub/0.3 (+public-profile-read)',
          Accept: 'text/html,application/xhtml+xml',
        },
        signal,
      });

      if (response.status === 404) {
        return this.empty(start, now, 404, 'NO_PLAYER_DATA', 'No csstats.gg player page was found for this SteamID64.');
      }
      if (response.status === 429) {
        return this.empty(start, now, 429, 'NO_PLAYER_DATA', 'csstats.gg rate limited the public request.', 'RATE_LIMITED');
      }
      if (!response.ok) {
        return this.empty(start, now, response.status, 'NO_PLAYER_DATA', `csstats.gg returned HTTP ${response.status}.`, 'ERROR');
      }

      const html = await response.text();
      const text = htmlToText(html);
      const access = detectAccessState(text);
      const premierRating = parsePremierRating(text);
      const { metrics, raw } = parsePublicMetrics(text, now);

      if (premierRating !== undefined) raw.premier_rating = premierRating;
      raw.public_profile_url = profileUrl;
      raw.detailed_stats_auth_gated = access.authGated;
      raw.human_verification_present = access.challenge;
      raw.rate_limit_notice_present = access.rateLimited;

      const hasPlayerPage = text.includes(steamId) || /Premier Season|Competitive|Wingman|Tracking (?:Inactive|Not Enabled)/i.test(text);
      if (!hasPlayerPage && !metrics.length && premierRating === undefined) {
        return this.empty(
          start,
          now,
          200,
          'NO_PLAYER_DATA',
          'The returned public page did not contain recognizable player data.'
        );
      }

      const playerDataStatus: ProviderFetchResult['player_data_status'] = metrics.length > 0
        ? 'PARTIAL_DATA'
        : premierRating !== undefined
          ? 'PARTIAL_DATA'
          : 'NO_PLAYER_DATA';

      let error: string | undefined;
      if (!metrics.length && access.authGated) {
        error = 'csstats.gg currently requires Steam login for detailed player statistics. Public profile metadata was retained, but no protected stats were accessed.';
      } else if (!metrics.length && access.challenge) {
        error = 'csstats.gg requested human verification for detailed statistics. No bypass was attempted.';
      }

      return {
        provider_id: this.id,
        provider_name: this.name,
        status: playerDataStatus === 'NO_PLAYER_DATA' ? 'AVAILABLE' : 'PARTIAL',
        transport_status: access.rateLimited ? 'RATE_LIMITED' : 'CONNECTED',
        player_data_status: playerDataStatus,
        http_status: 200,
        latency_ms: Date.now() - start,
        fetched_at: now,
        raw_profile: {
          profile_url: profileUrl,
          premier_rating: premierRating,
        },
        metrics,
        matches: [],
        raw_field_count: Object.keys(raw).length,
        canonical_metric_count: metrics.length,
        raw_payload_sanitized: raw,
        unmapped_fields: [],
        error,
        source_role: this.source_role,
      data_coverage: Math.min(1, metrics.length / 5),
      };
    } catch (error) {
      const aborted = error instanceof Error && error.name === 'AbortError';
      return this.empty(
        start,
        now,
        aborted ? 408 : 0,
        'NO_PLAYER_DATA',
        'Failed to query csstats.gg.',
        aborted ? 'TIMEOUT' : 'ERROR'
      );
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
      raw_profile: { profile_url: BASE_URL },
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
