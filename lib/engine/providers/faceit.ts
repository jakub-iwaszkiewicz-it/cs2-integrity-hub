// FACEIT Data API Adapter

import { ProviderAdapter, ProviderFetchResult } from './types';
import { MatchSummary, ProviderHealth, RawMetricValue } from '@/lib/types/player';
import { average, flattenPrimitiveFields, normalizePercent, parseNumeric, pickNumeric, uniqueStrings } from './utils';

const BASE_URL = 'https://open.faceit.com/data/v4';
type AnyRecord = Record<string, any>;

function createMetric(
  metricId: RawMetricValue['metric_id'],
  rawName: string,
  rawValue: number,
  normalizedValue: number,
  unit: string,
  sampleSize: number | null,
  now: string,
  rawScale: { min: number; max: number },
  confidence = 0.94,
  compatibility = 0.97
): RawMetricValue {
  return {
    metric_id: metricId,
    provider: 'faceit',
    provider_name: 'FACEIT Data API',
    raw_name: rawName,
    raw_value: rawValue,
    raw_scale: rawScale,
    normalized_value: normalizedValue,
    unit,
    sample_size: sampleSize,
    match_window: sampleSize && sampleSize <= 20 ? 'last_20' : 'lifetime',
    fetched_at: now,
    source_reliability: 0.97,
    methodology_compatibility: compatibility,
    confidence,
    source_origin: 'FACEIT Data API',
  };
}

function getStat(record: AnyRecord, aliases: string[]): number | null {
  return pickNumeric(record, aliases)?.value ?? null;
}

function averageRecent(items: AnyRecord[], aliases: string[]): { value: number; key: string; count: number } | null {
  const values: number[] = [];
  let observedKey = aliases[0];
  for (const item of items) {
    const stats = item?.stats && typeof item.stats === 'object' ? item.stats as AnyRecord : {};
    const found = pickNumeric(stats, aliases);
    if (found) {
      values.push(found.value);
      observedKey = found.key;
    }
  }
  const value = average(values);
  return value === null ? null : { value, key: observedKey, count: values.length };
}


function isBanActive(ban: AnyRecord): boolean {
  const raw = ban?.ends_at ?? ban?.endsAt;
  if (raw === null || raw === undefined || raw === '') return true;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const ms = raw > 1e12 ? raw : raw * 1000;
    return ms > Date.now();
  }
  if (typeof raw === 'string') {
    const numeric = Number(raw);
    if (Number.isFinite(numeric) && raw.trim() !== '') {
      const ms = numeric > 1e12 ? numeric : numeric * 1000;
      return ms > Date.now();
    }
    const parsed = Date.parse(raw);
    return Number.isFinite(parsed) ? parsed > Date.now() : true;
  }
  return true;
}

function parseFaceitMatches(items: AnyRecord[]): MatchSummary[] {
  return items.slice(0, 20).map((item, index) => {
    const stats = item?.stats && typeof item.stats === 'object' ? item.stats as AnyRecord : {};
    const kills = getStat(stats, ['Kills']);
    const deaths = getStat(stats, ['Deaths']);
    const assists = getStat(stats, ['Assists']);
    const kd = getStat(stats, ['K/D Ratio', 'K/D']) ?? (kills !== null && deaths !== null ? kills / Math.max(1, deaths) : null);
    const adr = getStat(stats, ['ADR', 'Average Damage / Round', 'Average Damage/Round']);
    const kast = getStat(stats, ['KAST %', 'KAST']);
    const hs = getStat(stats, ['Headshots %', 'Headshot %', 'HS %']);
    const rating = getStat(stats, ['Player Rating', 'Rating']);
    const rawResult = String(stats['Result'] ?? stats['Match Result'] ?? '').toLowerCase();
    const result: MatchSummary['result'] = rawResult === '1' || rawResult.includes('win')
      ? 'WIN'
      : rawResult === '0' || rawResult.includes('loss')
        ? 'LOSS'
        : 'UNKNOWN';
    const epoch = getStat(stats, ['Match Finished At', 'Finished At']);
    const playedAt = epoch
      ? new Date(epoch > 1e12 ? epoch : epoch * 1000).toISOString()
      : ''; // Unknown is preserved as unknown. Never fabricate a current timestamp.

    return {
      match_id: String(stats['Match Id'] ?? stats['Match ID'] ?? item?.match_id ?? `faceit-${index}`),
      source: 'faceit',
      map: String(stats['Map'] ?? stats['Map Name'] ?? 'Unknown map'),
      mode: 'faceit',
      played_at: playedAt,
      result,
      score: String(stats['Score'] ?? stats['Final Score'] ?? 'N/A'),
      kills,
      deaths,
      assists,
      adr,
      kd_ratio: kd !== null ? Number(kd.toFixed(2)) : null,
      kast,
      hs_percentage: hs,
      rating: rating !== null && rating <= 3.5 ? rating : null,
      skill_score: null,
      integrity_anomaly_score: null,
    };
  });
}

export class FaceitProviderAdapter implements ProviderAdapter {
  readonly id = 'faceit';
  readonly name = 'FACEIT Data API';
  readonly endpoint_url = `${BASE_URL}/players`;
  readonly integration_type = 'OFFICIAL_API';
  readonly source_role = 'DIRECT' as const;
  readonly requires_auth = true;
  readonly default_reliability = 0.97;

  isConfigured(): boolean {
    return Boolean(process.env.FACEIT_API_KEY);
  }

  async healthCheck(): Promise<ProviderHealth> {
    const configured = this.isConfigured();
    return {
      id: this.id,
      name: this.name,
      status: configured ? 'AVAILABLE' : 'AUTH_REQUIRED',
      transport_status: configured ? 'NOT_TESTED' : 'AUTH_REQUIRED',
      player_data_status: configured ? 'NOT_SUPPORTED' : 'INTEGRATION_UNAVAILABLE',
      integration_type: this.integration_type,
      source_role: this.source_role,
      requires_auth: true,
      is_configured: configured,
      latency_ms: 0,
      last_fetched_at: null,
      last_error: configured ? null : 'FACEIT_API_KEY is not configured.',
      reliability_score: this.default_reliability,
      description: 'Official FACEIT Data API for public player identity, ELO, lifetime and match-level statistics.',
      endpoint_url: this.endpoint_url,
    };
  }

  async fetchPlayerData(steamId: string, signal?: AbortSignal): Promise<ProviderFetchResult> {
    const start = Date.now();
    const apiKey = process.env.FACEIT_API_KEY;
    const now = new Date().toISOString();

    if (!apiKey) return this.empty(start, now, 401, 'AUTH_REQUIRED', 'INTEGRATION_UNAVAILABLE', 'FACEIT_API_KEY is not configured.');

    const headers = { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' };

    try {
      const playerRes = await fetch(`${BASE_URL}/players?game=cs2&game_player_id=${encodeURIComponent(steamId)}`, { headers, signal });
      if (playerRes.status === 404) return this.empty(start, now, 404, 'CONNECTED', 'NO_PLAYER_DATA', 'No FACEIT CS2 profile linked to this SteamID64.');
      if (playerRes.status === 429) return this.empty(start, now, 429, 'RATE_LIMITED', 'INTEGRATION_UNAVAILABLE', 'FACEIT rate limit reached.');
      if (playerRes.status === 401 || playerRes.status === 403) return this.empty(start, now, playerRes.status, 'AUTH_REQUIRED', 'INTEGRATION_UNAVAILABLE', 'FACEIT rejected the API key.');
      if (!playerRes.ok) return this.empty(start, now, playerRes.status, 'ERROR', 'INTEGRATION_UNAVAILABLE', `FACEIT returned HTTP ${playerRes.status}.`);

      const playerData = await playerRes.json() as AnyRecord;
      const cs2 = playerData.games?.cs2 ?? {};
      const playerId = String(playerData.player_id ?? '');
      const faceitElo = parseNumeric(cs2.faceit_elo);
      const faceitLevel = parseNumeric(cs2.skill_level);

      let lifetime: AnyRecord = {};
      let recentItems: AnyRecord[] = [];
      let bans: AnyRecord[] = [];

      if (playerId) {
        const [lifetimeRes, recentRes, bansRes] = await Promise.allSettled([
          fetch(`${BASE_URL}/players/${playerId}/stats/cs2`, { headers, signal }),
          fetch(`${BASE_URL}/players/${playerId}/games/cs2/stats?offset=0&limit=20`, { headers, signal }),
          fetch(`${BASE_URL}/players/${playerId}/bans?offset=0&limit=100`, { headers, signal }),
        ]);

        if (lifetimeRes.status === 'fulfilled' && lifetimeRes.value.ok) {
          const body = await lifetimeRes.value.json() as AnyRecord;
          lifetime = body.lifetime && typeof body.lifetime === 'object' ? body.lifetime : {};
        }
        if (recentRes.status === 'fulfilled' && recentRes.value.ok) {
          const body = await recentRes.value.json() as AnyRecord;
          recentItems = Array.isArray(body.items) ? body.items : [];
        }
        if (bansRes.status === 'fulfilled' && bansRes.value.ok) {
          const body = await bansRes.value.json() as AnyRecord;
          bans = Array.isArray(body.items) ? body.items : [];
        }
      }

      const metrics: RawMetricValue[] = [];
      const mappedKeys = new Set<string>();
      const lifetimeMatches = getStat(lifetime, ['Matches', 'Total Matches']);
      const preferredSample = recentItems.length >= 3 ? recentItems.length : lifetimeMatches;

      const addRecentOrLifetime = (
        metricId: RawMetricValue['metric_id'],
        aliases: string[],
        unit: string,
        max: number,
        transform: (value: number) => number = (v) => v,
        compatibility = 0.97
      ) => {
        const recent = averageRecent(recentItems, aliases);
        if (recent && recent.count >= 3) {
          const normalized = transform(recent.value);
          const rawScale = unit === '%' && recent.value >= 0 && recent.value <= 1 && normalized !== recent.value
            ? { min: 0, max: 1 }
            : { min: 0, max };
          metrics.push(createMetric(metricId, `FACEIT ${recent.key} (recent ${recent.count})`, recent.value, normalized, unit, recent.count, now, rawScale, 0.95, compatibility));
          mappedKeys.add(`recent.${recent.key}`);
          return;
        }
        const lifetimeFound = pickNumeric(lifetime, aliases);
        if (lifetimeFound) {
          const normalized = transform(lifetimeFound.value);
          const rawScale = unit === '%' && lifetimeFound.value >= 0 && lifetimeFound.value <= 1 && normalized !== lifetimeFound.value
            ? { min: 0, max: 1 }
            : { min: 0, max };
          const metric = createMetric(metricId, `FACEIT ${lifetimeFound.key} (lifetime)`, lifetimeFound.value, normalized, unit, lifetimeMatches, now, rawScale, 0.92, compatibility);
          metric.match_window = 'lifetime';
          metrics.push(metric);
          mappedKeys.add(`lifetime.${lifetimeFound.key}`);
        }
      };

      addRecentOrLifetime('kd_ratio', ['K/D Ratio', 'Average K/D Ratio', 'K/D'], 'ratio', 4);
      addRecentOrLifetime('adr', ['ADR', 'Average Damage / Round', 'Average Damage/Round'], 'hp/rnd', 200);
      addRecentOrLifetime('kast_percentage', ['KAST %', 'KAST'], '%', 100, normalizePercent, 0.98);
      addRecentOrLifetime('headshot_percentage', ['Headshots %', 'Average Headshots %', 'Headshot %', 'HS %'], '%', 100, normalizePercent, 0.96);
      addRecentOrLifetime('rating', ['Player Rating', 'Rating'], 'rating', 3, (v) => v, 0.9);
      addRecentOrLifetime('win_rate', ['Win Rate %', 'Win Rate'], '%', 100, normalizePercent, 0.95);
      addRecentOrLifetime('utility_damage_per_round', ['UDR', 'Utility Damage / Round', 'Utility Damage per Round'], 'hp/rnd', 50, (v) => v, 0.96);
      addRecentOrLifetime('flash_assists', ['Flash Assists', 'Average Flash Assists'], 'assists/match', 15, (v) => v, 0.95);
      addRecentOrLifetime('impact_rating', ['Impact Rating', 'Impact'], 'rating', 3, (v) => v, 0.9);
      addRecentOrLifetime('damage_difference_per_round', ['Damage Difference / Round', 'Damage Difference per Round'], 'hp/rnd', 80, (v) => v, 0.95);
      addRecentOrLifetime('trade_kill_rate', ['Trade Kill %', 'Trade Kills %', 'Trade Kill Rate'], '%', 100, normalizePercent, 0.9);

      // Opening duel win rate is derived only when both recent first-kill and first-death fields are actually present.
      let firstKills = 0;
      let firstDeaths = 0;
      let openingSamples = 0;
      for (const item of recentItems) {
        const stats = item?.stats && typeof item.stats === 'object' ? item.stats as AnyRecord : {};
        const fk = getStat(stats, ['First Kills', 'Opening Kills']);
        const fd = getStat(stats, ['First Deaths', 'Opening Deaths']);
        if (fk !== null && fd !== null) {
          firstKills += fk;
          firstDeaths += fd;
          openingSamples += 1;
        }
      }
      if (openingSamples >= 3 && firstKills + firstDeaths > 0) {
        const winRate = (firstKills / (firstKills + firstDeaths)) * 100;
        metrics.push(createMetric('opening_duel_win_rate', 'FACEIT Opening Duel Win Rate (derived)', winRate, winRate, '%', openingSamples, now, { min: 0, max: 100 }, 0.86, 0.88));
      }

      const rawPayload = flattenPrimitiveFields({
        player_id: playerData.player_id,
        nickname: playerData.nickname,
        avatar: playerData.avatar,
        country: playerData.country,
        verified: playerData.verified,
        activated_at: playerData.activated_at,
        cs2,
        lifetime,
        recent_match_count: recentItems.length,
        ban_count: bans.length,
      });

      const allStatKeys = [
        ...Object.keys(lifetime).map((key) => `lifetime.${key}`),
        ...recentItems.flatMap((item) => Object.keys(item?.stats ?? {}).map((key) => `recent.${key}`)),
      ];
      const unmappedFields = uniqueStrings(allStatKeys.filter((key) => !mappedKeys.has(key)));
      const faceitBanned = bans.some(isBanActive);

      return {
        provider_id: this.id,
        provider_name: this.name,
        status: 'AVAILABLE',
        transport_status: 'CONNECTED',
        player_data_status: metrics.length ? 'DATA_AVAILABLE' : 'PARTIAL_DATA',
        http_status: 200,
        latency_ms: Date.now() - start,
        fetched_at: now,
        raw_profile: {
          nickname: playerData.nickname,
          avatar_url: playerData.avatar,
          profile_url: playerData.faceit_url || `https://www.faceit.com/en/players/${playerData.nickname}`,
          faceit_id: playerId,
          faceit_elo: faceitElo ?? undefined,
          faceit_level: faceitLevel ?? undefined,
          total_matches: lifetimeMatches ?? undefined,
          country_code: playerData.country,
          faceit_banned: faceitBanned,
        },
        metrics,
        matches: parseFaceitMatches(recentItems),
        raw_field_count: Object.keys(rawPayload).length,
        canonical_metric_count: metrics.length,
        raw_payload_sanitized: rawPayload,
        unmapped_fields: unmappedFields,
        source_role: this.source_role,
      data_coverage: Math.min(1, metrics.length / 10),
      };
    } catch (err) {
      return this.empty(start, now, 0, 'ERROR', 'NO_PLAYER_DATA', err instanceof Error ? err.message : 'FACEIT request failed.');
    }
  }

  private empty(
    start: number,
    now: string,
    httpStatus: number,
    transport: ProviderFetchResult['transport_status'],
    playerData: ProviderFetchResult['player_data_status'],
    error: string
  ): ProviderFetchResult {
    return {
      provider_id: this.id,
      provider_name: this.name,
      status: transport === 'AUTH_REQUIRED' ? 'AUTH_REQUIRED' : transport === 'RATE_LIMITED' ? 'RATE_LIMITED' : transport === 'ERROR' ? 'ERROR' : 'AVAILABLE',
      transport_status: transport,
      player_data_status: playerData,
      http_status: httpStatus || undefined,
      latency_ms: Date.now() - start,
      fetched_at: now,
      raw_profile: {},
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
