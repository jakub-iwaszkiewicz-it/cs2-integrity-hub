import { withDeadline, redactDiagnostics } from './http-safety';
// Provider Registry & Parallel Query Orchestrator

import { ProviderAdapter, ProviderFetchResult, ProviderIdentityContext } from './types';
import { SteamProviderAdapter } from './steam';
import { FaceitProviderAdapter } from './faceit';
import { LeetifyProviderAdapter } from './leetify';
import { CSStatsProviderAdapter } from './csstats';
import { CSSTProviderAdapter } from './csst';
import { CSRepProviderAdapter } from './csrep';
import {
  CSWatchProviderAdapter,
  ProfilePeekProviderAdapter,
  CSNinjaProviderAdapter,
  ReportedProviderAdapter,
  CSCheckProviderAdapter,
  ZeroStrikeProviderAdapter,
  SmurfScannerProviderAdapter,
} from './relay-providers';
import { SteamSetsProviderAdapter } from './steamsets';
import {
  FPSHeavenProviderAdapter,
  ScopeProviderAdapter,
  CSGrindProviderAdapter,
  TrackBansProviderAdapter,
  FaceitToolsProviderAdapter,
  FullBuyProviderAdapter,
  CS2TrackerProviderAdapter,
  CCStatsProviderAdapter,
} from './reference-providers';
import { ProviderHealth, ProviderId } from '@/lib/types/player';

export class ProviderRegistry {
  private static instance: ProviderRegistry;
  private adapters: Map<ProviderId, ProviderAdapter> = new Map();

  private constructor() {
    this.register(new SteamProviderAdapter());
    this.register(new FaceitProviderAdapter());
    this.register(new LeetifyProviderAdapter());
    this.register(new CSStatsProviderAdapter());
    this.register(new CSRepProviderAdapter());
    this.register(new CSSTProviderAdapter());
    this.register(new CSWatchProviderAdapter());
    this.register(new ZeroStrikeProviderAdapter());
    this.register(new FPSHeavenProviderAdapter());
    this.register(new ProfilePeekProviderAdapter());
    this.register(new ScopeProviderAdapter());
    this.register(new CSNinjaProviderAdapter());
    this.register(new ReportedProviderAdapter());
    this.register(new CSGrindProviderAdapter());
    this.register(new SteamSetsProviderAdapter());
    this.register(new TrackBansProviderAdapter());
    this.register(new FaceitToolsProviderAdapter());
    this.register(new SmurfScannerProviderAdapter());
    this.register(new FullBuyProviderAdapter());
    this.register(new CS2TrackerProviderAdapter());
    this.register(new CCStatsProviderAdapter());
    this.register(new CSCheckProviderAdapter());
  }

  public static getInstance(): ProviderRegistry {
    if (!ProviderRegistry.instance) {
      ProviderRegistry.instance = new ProviderRegistry();
    }
    return ProviderRegistry.instance;
  }

  public register(adapter: ProviderAdapter): void {
    this.adapters.set(adapter.id, adapter);
  }

  public getAdapter(id: ProviderId): ProviderAdapter | undefined {
    return this.adapters.get(id);
  }

  public getAllAdapters(): ProviderAdapter[] {
    return Array.from(this.adapters.values());
  }

  // Health check across all registered data providers
  public async getHealthChecks(): Promise<ProviderHealth[]> {
    const checks = await Promise.allSettled(
      this.getAllAdapters().map((adapter) => adapter.healthCheck())
    );

    return checks.map((res, index) => {
      if (res.status === 'fulfilled') {
        return res.value;
      }
      const adapter = this.getAllAdapters()[index];
      return {
        id: adapter.id,
        name: adapter.name,
        status: 'ERROR',
        transport_status: 'ERROR',
        player_data_status: 'INTEGRATION_UNAVAILABLE',
        integration_type: adapter.integration_type,
        source_role: adapter.source_role,
        requires_auth: adapter.requires_auth,
        is_configured: false,
        latency_ms: 0,
        last_fetched_at: new Date().toISOString(),
        last_error: res.reason instanceof Error ? res.reason.message : 'Health check failed',
        reliability_score: adapter.default_reliability,
        description: 'Failed to verify provider status',
        endpoint_url: adapter.endpoint_url,
      };
    });
  }

  private static steamAccountId(steamId: string): string {
    try {
      const base = BigInt('76561197960265728');
      const value = BigInt(steamId) - base;
      return value >= BigInt(0) ? value.toString() : '';
    } catch {
      return '';
    }
  }

  private static extractSteamVanity(profileUrl: unknown): string | undefined {
    if (typeof profileUrl !== 'string') return undefined;
    const match = profileUrl.match(/^https?:\/\/(?:www\.)?steamcommunity\.com\/id\/([^/?#]+)\/?/i);
    return match?.[1] ? decodeURIComponent(match[1]) : undefined;
  }

  private async queryAdapter(
    adapter: ProviderAdapter,
    steamId: string,
    timeoutMs: number,
    identity?: ProviderIdentityContext
  ): Promise<ProviderFetchResult> {
    try {
      const result = await withDeadline(signal => adapter.fetchPlayerData(steamId, signal, identity), timeoutMs);
      return { ...result, raw_payload_sanitized: redactDiagnostics(result.raw_payload_sanitized) as ProviderFetchResult['raw_payload_sanitized'], error: result.error ? String(redactDiagnostics(result.error)) : undefined };
    } catch (err) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      return {
        provider_id: adapter.id,
        provider_name: adapter.name,
        status: 'ERROR',
        transport_status: isAbort ? 'TIMEOUT' : 'ERROR',
        player_data_status: 'NO_PLAYER_DATA',
        http_status: isAbort ? 408 : 500,
        latency_ms: timeoutMs,
        fetched_at: new Date().toISOString(),
        raw_profile: {},
        metrics: [],
        raw_field_count: 0,
        canonical_metric_count: 0,
        raw_payload_sanitized: {},
        unmapped_fields: [],
        error: isAbort ? `Provider timed out after ${timeoutMs}ms` : 'Provider query failed.',
        source_role: adapter.source_role,
        data_coverage: 0.0,
      } as ProviderFetchResult;
    }
  }

  // Provider discovery is staged intentionally. Steam + FACEIT establish canonical aliases first,
  // then vanity/slug-based providers receive those aliases without guessing from the display nickname.
  public async queryAllProviders(
    steamId: string,
    timeoutMs = 10000
  ): Promise<{
    results: ProviderFetchResult[];
    healthStatuses: ProviderHealth[];
  }> {
    const adapters = this.getAllAdapters();
    const steamAdapter = this.getAdapter('steam');
    const faceitAdapter = this.getAdapter('faceit');

    const baseIdentity: ProviderIdentityContext = {
      steam_id64: steamId,
      steam_account_id: ProviderRegistry.steamAccountId(steamId),
    };

    const bootstrapAdapters = [steamAdapter, faceitAdapter].filter((item): item is ProviderAdapter => Boolean(item));
    const bootstrapResults = await Promise.all(
      bootstrapAdapters.map((adapter) => this.queryAdapter(adapter, steamId, timeoutMs, baseIdentity))
    );

    const steamResult = bootstrapResults.find((result) => result.provider_id === 'steam');
    const faceitResult = bootstrapResults.find((result) => result.provider_id === 'faceit');
    const steamVanity = typeof steamResult?.raw_profile.steam_vanity === 'string'
      ? steamResult.raw_profile.steam_vanity
      : ProviderRegistry.extractSteamVanity(steamResult?.raw_profile.profile_url);
    const steamPersonaName = typeof steamResult?.raw_profile.nickname === 'string' ? steamResult.raw_profile.nickname : undefined;
    const faceitNickname = typeof faceitResult?.raw_profile.nickname === 'string' ? faceitResult.raw_profile.nickname : undefined;

    const identity: ProviderIdentityContext = {
      ...baseIdentity,
      steam_vanity: steamVanity,
      steam_persona_name: steamPersonaName,
      faceit_nickname: faceitNickname,
    };

    const bootstrapIds = new Set(bootstrapAdapters.map((adapter) => adapter.id));
    const remaining = adapters.filter((adapter) => !bootstrapIds.has(adapter.id));
    const remainingResults = await Promise.all(
      remaining.map((adapter) => this.queryAdapter(adapter, steamId, timeoutMs, identity))
    );
    const results = [...bootstrapResults, ...remainingResults];

    const baseHealthStatuses = await this.getHealthChecks();
    const healthStatuses: ProviderHealth[] = baseHealthStatuses.map((h) => {
      const live = results.find((r) => r.provider_id === h.id);
      if (live) {
        return {
          ...h,
          status: live.status,
          transport_status: live.transport_status,
          player_data_status: live.player_data_status,
          latency_ms: live.latency_ms,
          last_fetched_at: live.fetched_at,
          last_error: live.error || h.last_error,
          profile_url: typeof live.raw_profile.profile_url === 'string' ? live.raw_profile.profile_url : h.profile_url,
          raw_field_count: live.raw_field_count,
          canonical_metric_count: live.canonical_metric_count,
          raw_payload_sanitized: live.raw_payload_sanitized,
          unmapped_fields: live.unmapped_fields,
        };
      }
      return h;
    });

    return { results, healthStatuses };
  }
}
