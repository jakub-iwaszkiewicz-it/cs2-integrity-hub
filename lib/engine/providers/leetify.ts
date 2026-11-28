import { safeProviderFetch } from './http-safety';
// Leetify Public CS API Adapter
// Official public API: https://api-public.cs-prod.leetify.com
// Policy-sensitive behavior:
// - Leetify observations are displayed verbatim after unit-only normalization.
// - They are excluded from cross-provider averaging.
// - Profiles containing Leetify player data are not cached by profile-builder.

import { ProviderAdapter, ProviderFetchResult } from './types';
import { MatchSummary, ProviderHealth, RawMetricValue } from '@/lib/types/player';
import {
  flattenPrimitiveFields,
  normalizePercent,
  normalizeReactionTimeMs,
  parseNumeric,
  uniqueStrings,
} from './utils';

const BASE_URL = 'https://api-public.cs-prod.leetify.com';
type AnyRecord = Record<string, any>;

type FlatHit = { key: string; value: number };

function getNumber(obj: AnyRecord | undefined, ...keys: string[]): number | null {
  if (!obj) return null;
  for (const key of keys) {
    const value = parseNumeric(obj[key]);
    if (value !== null) return value;
  }
  return null;
}

function normalizePath(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');
}

function pickFlatNumber(flat: Record<string, unknown>, aliases: string[]): FlatHit | null {
  const normalizedAliases = aliases.map(normalizePath);
  const entries = Object.entries(flat);

  for (const [key, raw] of entries) {
    const normalizedKey = normalizePath(key);
    if (normalizedAliases.includes(normalizedKey)) {
      const value = parseNumeric(raw);
      if (value !== null) return { key, value };
    }
  }

  for (const [key, raw] of entries) {
    const normalizedKey = normalizePath(key);
    if (normalizedAliases.some((alias) => normalizedKey.endsWith(`.${alias}`) || normalizedKey === alias)) {
      const value = parseNumeric(raw);
      if (value !== null) return { key, value };
    }
  }
  return null;
}

function getFaceitRank(ranks: AnyRecord | undefined): { elo?: number; level?: number } {
  if (!ranks) return {};
  const faceit = ranks.faceit;
  if (typeof faceit === 'number') return { elo: faceit };
  if (faceit && typeof faceit === 'object') {
    return {
      elo: getNumber(faceit, 'elo', 'faceit_elo', 'rating') ?? undefined,
      level: getNumber(faceit, 'level', 'faceit_level', 'skill_level') ?? undefined,
    };
  }
  return {
    elo: getNumber(ranks, 'faceit_elo') ?? undefined,
    level: getNumber(ranks, 'faceit_level') ?? undefined,
  };
}

function getPremierRank(ranks: AnyRecord | undefined): number | undefined {
  if (!ranks) return undefined;
  const direct = getNumber(ranks, 'premier', 'premier_rating');
  if (direct !== null) return direct;
  if (ranks.premier && typeof ranks.premier === 'object') {
    return getNumber(ranks.premier, 'rating', 'value', 'rank') ?? undefined;
  }
  return undefined;
}

function createMetric(
  metricId: RawMetricValue['metric_id'],
  rawName: string,
  rawValue: number,
  normalizedValue: number,
  rawScale: { min: number; max: number },
  unit: string,
  sampleSize: number | null,
  now: string,
  compatibility = 0.98,
  confidence = 0.94
): RawMetricValue {
  return {
    metric_id: metricId,
    provider: 'leetify',
    provider_name: 'Leetify Public CS API',
    raw_name: rawName,
    raw_value: rawValue,
    raw_scale: rawScale,
    normalized_value: normalizedValue,
    unit,
    sample_size: sampleSize,
    match_window: 'lifetime',
    fetched_at: now,
    source_reliability: 0.96,
    methodology_compatibility: compatibility,
    confidence,
    aggregation_allowed: false,
    analysis_allowed: true,
    independence_key: 'leetify',
    source_origin: 'Leetify Public CS API',
    aggregation_note: 'Leetify metrics are preserved as direct source observations and excluded from cross-provider averaging. Only unit representation is normalized where required.',
  };
}

function parseLeetifyMatches(payload: unknown, steamId: string): MatchSummary[] {
  const source = Array.isArray(payload)
    ? payload
    : payload && typeof payload === 'object' && Array.isArray((payload as AnyRecord).matches)
      ? (payload as AnyRecord).matches
      : payload && typeof payload === 'object' && Array.isArray((payload as AnyRecord).items)
        ? (payload as AnyRecord).items
        : [];

  const matches: MatchSummary[] = [];
  for (const rawMatch of source.slice(0, 30)) {
    if (!rawMatch || typeof rawMatch !== 'object') continue;
    const match = rawMatch as AnyRecord;
    const statsList = Array.isArray(match.stats) ? match.stats : [];
    const playerStats = statsList.find((p: AnyRecord) => String(p?.steam64_id ?? p?.steam_id ?? '') === steamId) as AnyRecord | undefined;

    // Match cards are informational. Derived per-match values are not fed back into Leetify metric aggregation.
    const kills = getNumber(playerStats, 'total_kills', 'kills');
    const deaths = getNumber(playerStats, 'total_deaths', 'deaths');
    const assists = getNumber(playerStats, 'total_assists', 'assists');
    const roundsWon = getNumber(playerStats, 'rounds_won');
    const roundsLost = getNumber(playerStats, 'rounds_lost');
    const kd = getNumber(playerStats, 'kd_ratio');
    const adr = getNumber(playerStats, 'adr', 'average_damage_per_round');
    const hsPct = getNumber(playerStats, 'headshot_percentage', 'hs_percentage');
    const rating = getNumber(playerStats, 'leetify_rating', 'rating');

    let result: MatchSummary['result'] = 'UNKNOWN';
    if (roundsWon !== null && roundsLost !== null) result = roundsWon > roundsLost ? 'WIN' : roundsWon < roundsLost ? 'LOSS' : 'TIE';

    const finishedAt = String(match.finished_at ?? match.finishedAt ?? match.created_at ?? '');
    const playedAt = finishedAt && !Number.isNaN(Date.parse(finishedAt)) ? new Date(finishedAt).toISOString() : '';

    matches.push({
      match_id: String(match.id ?? match.game_id ?? match.data_source_id ?? `leetify-${matches.length}`),
      source: 'leetify',
      map: String(match.map_name ?? match.map ?? 'Unknown map'),
      mode: String(match.data_source ?? '').toLowerCase().includes('faceit') ? 'faceit' : 'premier',
      played_at: playedAt,
      result,
      score: roundsWon !== null && roundsLost !== null ? `${roundsWon} - ${roundsLost}` : 'N/A',
      kills,
      deaths,
      assists,
      adr,
      kd_ratio: kd,
      kast: null,
      hs_percentage: hsPct,
      rating,
      skill_score: null,
      integrity_anomaly_score: null,
    });
  }
  return matches;
}

export class LeetifyProviderAdapter implements ProviderAdapter {
  readonly id = 'leetify' as const;
  readonly name = 'Leetify Public CS API';
  readonly endpoint_url = BASE_URL;
  readonly integration_type = 'OFFICIAL_API' as const;
  readonly source_role = 'DIRECT' as const;
  readonly requires_auth = false;
  readonly default_reliability = 0.96;

  isConfigured(): boolean { return true; }

  async healthCheck(): Promise<ProviderHealth> {
    const hasKey = Boolean(process.env.LEETIFY_API_KEY);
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
      description: hasKey
        ? 'Official Leetify Public CS API. Server-side API key configured.'
        : 'Official Leetify Public CS API. No API key configured, so stricter rate limits may apply.',
      endpoint_url: this.endpoint_url,
    };
  }

  async fetchPlayerData(steamId: string, signal?: AbortSignal): Promise<ProviderFetchResult> {
    const start = Date.now();
    const now = new Date().toISOString();
    const apiKey = process.env.LEETIFY_API_KEY;
    const headers: Record<string, string> = { Accept: 'application/json', 'User-Agent': 'CS2-Player-Integrity-Hub/0.3' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    try {
      const profileRes = await safeProviderFetch(`${BASE_URL}/v3/profile?steam64_id=${encodeURIComponent(steamId)}`, { headers, signal });
      if (profileRes.status === 404) return this.emptyResult(start, now, 404, 'NO_PLAYER_DATA', 'No public Leetify profile was found for this SteamID64.');
      if (profileRes.status === 401 || profileRes.status === 403) return this.emptyResult(start, now, profileRes.status, 'INTEGRATION_UNAVAILABLE', 'Leetify rejected the request. Check LEETIFY_API_KEY or current API access policy.', 'AUTH_REQUIRED');
      if (profileRes.status === 429) return this.emptyResult(start, now, 429, 'INTEGRATION_UNAVAILABLE', 'Leetify rate limit reached.', 'RATE_LIMITED');
      if (!profileRes.ok) return this.emptyResult(start, now, profileRes.status, 'INTEGRATION_UNAVAILABLE', `Leetify Public API returned HTTP ${profileRes.status}.`, 'ERROR');

      const data = (await profileRes.json()) as AnyRecord;
      const flat = flattenPrimitiveFields(data, '', {}, 5);
      const privacyMode = String(data.privacy_mode ?? '').toLowerCase();
      if (privacyMode === 'private') {
        return {
          ...this.emptyResult(start, now, 200, 'PRIVATE', 'Leetify profile is private.'),
          status: 'AVAILABLE',
          transport_status: 'CONNECTED',
          raw_profile: { nickname: data.name, profile_url: `https://leetify.com/app/profile/${steamId}` },
          raw_field_count: Object.keys(flat).length,
          raw_payload_sanitized: flat,
        };
      }

      const ranks = (data.ranks && typeof data.ranks === 'object' ? data.ranks : {}) as AnyRecord;
      const totalMatches = getNumber(data, 'total_matches');
      const metrics: RawMetricValue[] = [];
      const mappedKeys = new Set<string>();

      const addDirect = (
        metricId: RawMetricValue['metric_id'],
        aliases: string[],
        rawName: string,
        unit: string,
        scale: { min: number; max: number },
        normalize: (value: number) => number = (v) => v,
        compatibility = 0.98,
        confidence = 0.94
      ) => {
        const hit = pickFlatNumber(flat, aliases);
        if (!hit) return;
        const normalized = normalize(hit.value);
        if (!Number.isFinite(normalized)) return;
        const rawScale = unit === '%' && hit.value >= 0 && hit.value <= 1 && normalized !== hit.value
          ? { min: 0, max: 1 }
          : metricId === 'time_to_damage_ms' && hit.value > 0 && hit.value < 10 && normalized !== hit.value
            ? { min: 0, max: 2 }
            : scale;
        const observation = createMetric(metricId, rawName, hit.value, normalized, rawScale, unit, totalMatches, now, compatibility, confidence);
        observation.raw_payload_preview = hit.key;
        metrics.push(observation);
        mappedKeys.add(hit.key);
      };

      // Provider-defined score/rating fields.
      addDirect('aim_score', ['rating.aim'], 'Aim', '', { min: 0, max: 100 });
      addDirect('positioning_score', ['rating.positioning', 'rating.position'], 'Positioning', '', { min: 0, max: 100 });
      addDirect('utility_score', ['rating.utility'], 'Utility', '', { min: 0, max: 100 });
      addDirect('leetify_rating', ['rating.leetify', 'rating.rating', 'stats.leetify_rating'], 'Leetify Rating', 'rating', { min: -20, max: 20 }, (v) => v, 1, 0.95);
      addDirect('opening_rating', ['rating.opening'], 'Opening', 'rating', { min: -20, max: 20 }, (v) => v, 1, 0.94);
      addDirect('clutch_rating', ['rating.clutch'], 'Clutch', 'rating', { min: -20, max: 20 }, (v) => v, 1, 0.94);

      // Direct telemetry. No ratios/averages are reconstructed from Leetify totals here.
      addDirect('win_rate', ['winrate', 'stats.winrate', 'stats.win_rate'], 'Win Rate', '%', { min: 0, max: 100 }, normalizePercent);
      addDirect('crosshair_placement', ['stats.preaim', 'stats.crosshair_placement'], 'Crosshair Placement', '°', { min: 0, max: 30 }, (v) => v, 1, 0.95);
      addDirect('time_to_damage_ms', ['stats.reaction_time_ms', 'stats.time_to_damage_ms', 'stats.time_to_damage', 'stats.reaction_time'], 'Time to Damage', 'ms', { min: 0, max: 1200 }, normalizeReactionTimeMs, 0.98, 0.95);
      addDirect('counter_strafing', ['stats.counter_strafing_shots_good_ratio', 'stats.counter_strafing', 'stats.counter_strafe'], 'Counter-Strafing', '%', { min: 0, max: 100 }, normalizePercent, 0.98, 0.94);
      addDirect('spray_control', ['stats.spray_accuracy', 'stats.spray_control'], 'Spray Accuracy', '%', { min: 0, max: 100 }, normalizePercent, 0.96, 0.92);
      addDirect('accuracy_percentage', ['stats.accuracy_enemy_spotted', 'stats.accuracy'], 'Accuracy (Enemy Spotted)', '%', { min: 0, max: 100 }, normalizePercent, 0.95, 0.92);
      addDirect('head_accuracy_percentage', ['stats.accuracy_head', 'stats.head_accuracy'], 'Headshot Accuracy', '%', { min: 0, max: 100 }, normalizePercent, 0.96, 0.92);
      addDirect('kd_ratio', ['stats.kd_ratio', 'stats.kd'], 'K/D', 'ratio', { min: 0, max: 4 });
      addDirect('adr', ['stats.adr', 'stats.average_damage_per_round'], 'ADR', 'hp/rnd', { min: 0, max: 200 });
      addDirect('kast_percentage', ['stats.kast', 'stats.kast_percentage'], 'KAST', '%', { min: 0, max: 100 }, normalizePercent);
      addDirect('headshot_percentage', ['stats.headshot_percentage', 'stats.hs_percentage', 'stats.hs_kills_percentage'], 'Headshot Percentage', '%', { min: 0, max: 100 }, normalizePercent);
      addDirect('survival_rate', ['stats.rounds_survived_percentage', 'stats.survival_rate'], 'Survival Rate', '%', { min: 0, max: 100 }, normalizePercent, 0.98, 0.93);
      addDirect('trade_kill_rate', ['stats.trade_kills_success_percentage', 'stats.trade_kill_rate'], 'Trade Kill Success', '%', { min: 0, max: 100 }, normalizePercent, 0.97, 0.92);
      addDirect('he_damage_per_grenade', ['stats.he_foes_damage_avg', 'stats.avg_he_damage', 'stats.he_damage_avg'], 'Average HE Damage', 'hp/HE', { min: 0, max: 60 }, (v) => v, 0.96, 0.92);
      addDirect('enemies_flashed_per_flashbang', ['stats.flashbang_hit_foe_avg', 'stats.enemies_flashed_per_flashbang'], 'Enemies Flashed per Flashbang', 'flashed/flash', { min: 0, max: 5 }, (v) => v, 0.94, 0.9);
      addDirect('opening_duel_win_rate', ['stats.opening_duel_win_percentage', 'stats.opening_duel_win_rate'], 'Opening Duel Win Rate', '%', { min: 0, max: 100 }, normalizePercent, 0.95, 0.91);
      addDirect('clutch_rate', ['stats.clutch_win_percentage', 'stats.clutch_win_rate'], 'Clutch Win Rate', '%', { min: 0, max: 100 }, normalizePercent, 0.94, 0.9);

      let matches: MatchSummary[] = [];
      try {
        const matchRes = await safeProviderFetch(`${BASE_URL}/v3/profile/matches?steam64_id=${encodeURIComponent(steamId)}`, { headers, signal });
        if (matchRes.ok) matches = parseLeetifyMatches(await matchRes.json(), steamId);
      } catch {
        // Match history enrichment is optional.
      }

      const unmapped = uniqueStrings(Object.keys(flat).filter((key) => !mappedKeys.has(key)));
      const faceit = getFaceitRank(ranks);
      const premier = getPremierRank(ranks);
      const bans = Array.isArray(data.bans) ? data.bans : [];
      const faceitBanned = bans.some((ban: AnyRecord) => String(ban?.platform ?? ban?.source ?? '').toLowerCase().includes('faceit'));

      return {
        provider_id: this.id,
        provider_name: this.name,
        status: 'AVAILABLE',
        transport_status: 'CONNECTED',
        player_data_status: metrics.length > 0 ? 'DATA_AVAILABLE' : 'PARTIAL_DATA',
        http_status: 200,
        latency_ms: Date.now() - start,
        fetched_at: now,
        raw_profile: {
          nickname: data.name,
          profile_url: `https://leetify.com/app/profile/${steamId}`,
          premier_rating: premier,
          faceit_elo: faceit.elo,
          faceit_level: faceit.level,
          total_matches: totalMatches ?? undefined,
          first_match_date: data.first_match_date,
          faceit_banned: faceitBanned,
        },
        metrics,
        matches,
        raw_field_count: Object.keys(flat).length,
        canonical_metric_count: metrics.length,
        raw_payload_sanitized: flat,
        unmapped_fields: unmapped,
        source_role: this.source_role,
      data_coverage: Math.min(1, metrics.length / 20),
      };
    } catch (err) {
      const aborted = err instanceof Error && err.name === 'AbortError';
      return this.emptyResult(start, now, aborted ? 408 : 0, 'NO_PLAYER_DATA', 'Failed to query Leetify Public API', aborted ? 'TIMEOUT' : 'ERROR');
    }
  }

  private emptyResult(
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
      status: transport === 'RATE_LIMITED' ? 'RATE_LIMITED' : transport === 'ERROR' || transport === 'TIMEOUT' ? 'ERROR' : transport === 'AUTH_REQUIRED' ? 'AUTH_REQUIRED' : 'AVAILABLE',
      transport_status: transport,
      player_data_status: playerStatus,
      http_status: httpStatus || undefined,
      latency_ms: Date.now() - start,
      fetched_at: now,
      raw_profile: { profile_url: 'https://leetify.com' },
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
