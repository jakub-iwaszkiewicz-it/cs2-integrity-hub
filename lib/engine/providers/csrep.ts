import { safeProviderFetch } from './http-safety';
// CSRep.gg Official API Adapter
// Documented API server: https://csrep.gg/api
// Authentication: X-API-Key header
// This adapter intentionally treats CSRep trust/reputation as provenance metadata,
// not as a canonical gameplay performance metric or proof of cheating.

import { ProviderAdapter, ProviderFetchResult } from './types';
import { ProviderHealth } from '@/lib/types/player';
import { flattenPrimitiveFields, safeJson, uniqueStrings } from './utils';

const BASE_URL = 'https://csrep.gg/api';

type AnyRecord = Record<string, any>;

function getResult(payload: AnyRecord | any[] | null): AnyRecord | null {
  if (!payload || Array.isArray(payload) || typeof payload !== 'object') return null;
  const candidate = payload.result ?? payload.player ?? payload.data ?? payload;
  return candidate && typeof candidate === 'object' && !Array.isArray(candidate) ? candidate as AnyRecord : null;
}

function bool(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value;
  if (value === 1 || value === '1' || value === 'true') return true;
  if (value === 0 || value === '0' || value === 'false') return false;
  return undefined;
}

export class CSRepProviderAdapter implements ProviderAdapter {
  readonly id = 'csrep' as const;
  readonly name = 'CSRep.gg Official API';
  readonly endpoint_url = BASE_URL;
  readonly integration_type = 'OFFICIAL_API' as const;
  readonly source_role = 'DIRECT' as const;
  readonly requires_auth = true;
  readonly default_reliability = 0.9;

  isConfigured(): boolean {
    return Boolean(process.env.CSREP_API_KEY);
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
      last_error: configured ? null : 'CSREP_API_KEY is not configured.',
      reliability_score: this.default_reliability,
      description: configured
        ? 'Official CSRep.gg API is configured. Player-specific connectivity is verified during lookup.'
        : 'Official CSRep.gg API requires a server-side API key requested from CSRep.',
      endpoint_url: this.endpoint_url,
      raw_field_count: 0,
      canonical_metric_count: 0,
      unmapped_fields: [],
    };
  }

  async fetchPlayerData(steamId: string, signal?: AbortSignal): Promise<ProviderFetchResult> {
    const start = Date.now();
    const now = new Date().toISOString();
    const apiKey = process.env.CSREP_API_KEY;
    const profileUrl = `https://csrep.gg/player/${steamId}`;

    if (!apiKey) {
      return this.empty(start, now, 0, 'INTEGRATION_UNAVAILABLE', 'CSREP_API_KEY is not configured.', 'AUTH_REQUIRED', profileUrl);
    }

    try {
      const response = await safeProviderFetch(`${BASE_URL}/players/${encodeURIComponent(steamId)}`, {
        signal,
        redirect: 'error',
        headers: {
          Accept: 'application/json',
          'X-API-Key': apiKey,
          'User-Agent': 'CS2-Player-Integrity-Hub/0.3',
        },
      });

      if (response.status === 401 || response.status === 403) {
        return this.empty(start, now, response.status, 'INTEGRATION_UNAVAILABLE', 'CSRep rejected the API key or access is not authorized.', 'AUTH_REQUIRED', profileUrl);
      }
      if (response.status === 404) {
        return this.empty(start, now, 404, 'NO_PLAYER_DATA', 'CSRep has no player record for this SteamID64.', 'CONNECTED', profileUrl);
      }
      if (response.status === 429) {
        return this.empty(start, now, 429, 'NO_PLAYER_DATA', 'CSRep API rate limit reached.', 'RATE_LIMITED', profileUrl);
      }
      if (!response.ok) {
        return this.empty(start, now, response.status, 'NO_PLAYER_DATA', `CSRep API returned HTTP ${response.status}.`, 'ERROR', profileUrl);
      }

      const payload = await safeJson(response);
      const result = getResult(payload);
      if (!result) {
        return this.empty(start, now, 200, 'NO_PLAYER_DATA', 'CSRep returned no usable player object.', 'CONNECTED', profileUrl);
      }

      const flat = flattenPrimitiveFields(result, '', {}, 5);
      const bans = result.bans && typeof result.bans === 'object' ? result.bans as AnyRecord : {};
      const vac = bool(bans.vac);
      const game = bool(bans.game);
      const faceit = bool(bans.faceit);
      const community = bool(bans.community);
      const economy = bool(bans.economy);
      const overwatch = bool(bans.overwatch);
      const trustRating = typeof result.trust_rating === 'number' && Number.isFinite(result.trust_rating)
        ? result.trust_rating
        : null;

      const rawPayload: Record<string, unknown> = {
        id: String(result.id ?? steamId),
        name: typeof result.name === 'string' ? result.name : undefined,
        trust_rating: trustRating,
        bans: {
          vac,
          game,
          faceit,
          community,
          economy,
          overwatch,
        },
      };

      // Preserve any additional primitive fields so they can be audited without inventing mappings.
      for (const [key, value] of Object.entries(flat)) {
        if (!(key in rawPayload)) rawPayload[key] = value;
      }

      const mappedRawKeys = new Set([
        'id', 'name', 'trust_rating',
        'bans.vac', 'bans.game', 'bans.faceit', 'bans.community', 'bans.economy', 'bans.overwatch',
      ]);
      const unmapped = uniqueStrings(Object.keys(flat).filter((key) => !mappedRawKeys.has(key)));

      return {
        provider_id: this.id,
        provider_name: this.name,
        status: 'AVAILABLE',
        transport_status: 'CONNECTED',
        player_data_status: 'DATA_AVAILABLE',
        http_status: 200,
        latency_ms: Date.now() - start,
        fetched_at: now,
        raw_profile: {
          nickname: typeof result.name === 'string' ? result.name : undefined,
          profile_url: profileUrl,
          vac_banned: vac,
          community_banned: community,
          faceit_banned: faceit,
          game_banned: game,
          economy_banned: economy,
          overwatch_banned: overwatch,
          trust_rating: trustRating,
        },
        // CSRep reputation/trust is intentionally not mapped to a gameplay canonical metric.
        metrics: [],
        matches: [],
        raw_field_count: Object.keys(flat).length,
        canonical_metric_count: 0,
        raw_payload_sanitized: rawPayload,
        unmapped_fields: unmapped,
        source_role: this.source_role,
      data_coverage: 0,
      };
    } catch (error) {
      const aborted = error instanceof Error && error.name === 'AbortError';
      return this.empty(
        start,
        now,
        aborted ? 408 : 0,
        'NO_PLAYER_DATA',
        'Failed to query CSRep API.',
        aborted ? 'TIMEOUT' : 'ERROR',
        profileUrl
      );
    }
  }

  private empty(
    start: number,
    now: string,
    httpStatus: number,
    playerStatus: ProviderFetchResult['player_data_status'],
    error: string,
    transport: ProviderFetchResult['transport_status'],
    profileUrl: string
  ): ProviderFetchResult {
    return {
      provider_id: this.id,
      provider_name: this.name,
      status: transport === 'AUTH_REQUIRED'
        ? 'AUTH_REQUIRED'
        : transport === 'RATE_LIMITED'
          ? 'RATE_LIMITED'
          : transport === 'ERROR' || transport === 'TIMEOUT'
            ? 'ERROR'
            : 'AVAILABLE',
      transport_status: transport,
      player_data_status: playerStatus,
      http_status: httpStatus || undefined,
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
