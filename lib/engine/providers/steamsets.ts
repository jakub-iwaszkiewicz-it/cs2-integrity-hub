import { safeProviderFetch } from './http-safety';
// SteamSets official API adapter. This enriches Steam account metadata; it is not a gameplay telemetry source.
import { ProviderAdapter, ProviderFetchResult, ProviderIdentityContext } from './types';
import { ProviderHealth } from '@/lib/types/player';
import { flattenPrimitiveFields, safeJson, uniqueStrings } from './utils';

const BASE_URL = 'https://api.steamsets.com/v1';

type AnyRecord = Record<string, any>;

function unwrap(payload: AnyRecord | any[] | null): AnyRecord | null {
  if (!payload || Array.isArray(payload)) return null;
  const candidate = payload.account ?? payload.result ?? payload.data ?? payload;
  return candidate && typeof candidate === 'object' && !Array.isArray(candidate) ? candidate : null;
}

function firstString(obj: AnyRecord, keys: string[]): string | undefined {
  for (const key of keys) if (typeof obj[key] === 'string' && obj[key].trim()) return obj[key];
  return undefined;
}

function firstNumber(obj: AnyRecord, keys: string[]): number | undefined {
  for (const key of keys) if (typeof obj[key] === 'number' && Number.isFinite(obj[key])) return obj[key];
  return undefined;
}

export class SteamSetsProviderAdapter implements ProviderAdapter {
  readonly id = 'steamsets' as const;
  readonly name = 'SteamSets Official API';
  readonly endpoint_url = BASE_URL;
  readonly integration_type = 'OFFICIAL_API' as const;
  readonly source_role = 'DIRECT' as const;
  readonly requires_auth = true;
  readonly default_reliability = 0.9;

  isConfigured(): boolean { return Boolean(process.env.STEAMSETS_API_KEY); }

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
      last_error: configured ? null : 'STEAMSETS_API_KEY is not configured.',
      reliability_score: this.default_reliability,
      description: 'Official SteamSets JSON API. Enriches public Steam account, badge, location and leaderboard metadata. It does not manufacture gameplay statistics.',
      endpoint_url: this.endpoint_url,
      raw_field_count: 0,
      canonical_metric_count: 0,
      unmapped_fields: [],
    };
  }

  async fetchPlayerData(steamId: string, signal?: AbortSignal, identity?: ProviderIdentityContext): Promise<ProviderFetchResult> {
    const start = Date.now();
    const now = new Date().toISOString();
    const token = process.env.STEAMSETS_API_KEY;
    // SteamID64 route is the canonical, identity-stable SteamSets player URL.
    // Vanity links may change and are therefore not used as the primary profile link.
    const profileUrl = `https://steamsets.com/profiles/${steamId}`;
    if (!token) return this.empty(start, now, 'AUTH_REQUIRED', 'INTEGRATION_UNAVAILABLE', 'STEAMSETS_API_KEY is not configured.', profileUrl);

    try {
      const response = await safeProviderFetch(`${BASE_URL}/account.getInfo`, {
        method: 'POST',
        signal,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'User-Agent': 'CS2-Player-Integrity-Hub/0.5',
        },
        body: JSON.stringify({ id: { steamId64: steamId } }),
      });

      if (response.status === 401 || response.status === 403) return this.empty(start, now, 'AUTH_REQUIRED', 'INTEGRATION_UNAVAILABLE', `SteamSets rejected the API key (HTTP ${response.status}).`, profileUrl, response.status);
      if (response.status === 404) return this.empty(start, now, 'CONNECTED', 'NO_PLAYER_DATA', 'SteamSets has no account record for this SteamID64.', profileUrl, 404);
      if (response.status === 429) return this.empty(start, now, 'RATE_LIMITED', 'NO_PLAYER_DATA', 'SteamSets API rate limit reached.', profileUrl, 429);
      if (!response.ok) return this.empty(start, now, 'ERROR', 'NO_PLAYER_DATA', `SteamSets API returned HTTP ${response.status}.`, profileUrl, response.status);

      const payload = await safeJson(response);
      const account = unwrap(payload);
      if (!account) return this.empty(start, now, 'CONNECTED', 'NO_PLAYER_DATA', 'SteamSets returned no usable account object.', profileUrl, 200);
      const flat = flattenPrimitiveFields(account, '', {}, 5);

      const countryCode = account.country?.code ?? account.location?.countryCode ?? account.countryCode;
      const rawProfile = {
        nickname: firstString(account, ['name', 'personaName', 'displayName', 'username']),
        avatar_url: firstString(account, ['avatar', 'avatarUrl', 'avatarFull', 'avatarMedium']),
        profile_url: profileUrl,
        steam_level: firstNumber(account, ['level', 'steamLevel', 'xpLevel']),
        account_created_at: firstString(account, ['createdAt', 'accountCreatedAt', 'registeredAt']),
        country_code: typeof countryCode === 'string' ? countryCode : undefined,
        steamsets_badge_count: firstNumber(account, ['badgeCount', 'badgesCount']),
        steamsets_xp: firstNumber(account, ['xp', 'steamXp']),
        steamsets_rank: firstNumber(account, ['rank', 'leaderboardRank']),
      };

      return {
        provider_id: this.id,
        provider_name: this.name,
        status: 'AVAILABLE',
        transport_status: 'CONNECTED',
        player_data_status: 'DATA_AVAILABLE',
        http_status: 200,
        latency_ms: Date.now() - start,
        fetched_at: now,
        raw_profile: rawProfile,
        metrics: [],
        matches: [],
        raw_field_count: Object.keys(flat).length,
        canonical_metric_count: 0,
        raw_payload_sanitized: flat,
        unmapped_fields: uniqueStrings(Object.keys(flat)),
        source_role: this.source_role,
        data_coverage: 0,
      };
    } catch (error) {
      const aborted = error instanceof Error && error.name === 'AbortError';
      return this.empty(start, now, aborted ? 'TIMEOUT' : 'ERROR', 'NO_PLAYER_DATA', 'SteamSets request failed.', profileUrl, aborted ? 408 : undefined);
    }
  }

  private empty(
    start: number,
    now: string,
    transport: ProviderFetchResult['transport_status'],
    playerStatus: ProviderFetchResult['player_data_status'],
    error: string,
    profileUrl: string,
    httpStatus?: number
  ): ProviderFetchResult {
    return {
      provider_id: this.id,
      provider_name: this.name,
      status: transport === 'AUTH_REQUIRED' ? 'AUTH_REQUIRED' : transport === 'RATE_LIMITED' ? 'RATE_LIMITED' : transport === 'ERROR' || transport === 'TIMEOUT' ? 'ERROR' : 'AVAILABLE',
      transport_status: transport,
      player_data_status: playerStatus,
      http_status: httpStatus,
      latency_ms: Date.now() - start,
      fetched_at: now,
      raw_profile: { profile_url: profileUrl },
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
