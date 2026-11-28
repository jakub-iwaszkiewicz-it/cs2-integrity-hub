import { ProviderAdapter, ProviderFetchResult, ProviderIdentityContext } from './types';
import { ProviderHealth, ProviderId } from '@/lib/types/player';

abstract class ReferenceProvider implements ProviderAdapter {
  abstract readonly id: ProviderId;
  abstract readonly name: string;
  abstract readonly endpoint_url: string;
  readonly integration_type = 'LINK_OUT' as const;
  readonly source_role = 'REFERENCE' as const;
  readonly requires_auth = false;
  abstract readonly default_reliability: number;
  abstract readonly reason: string;
  abstract playerUrl(steamId: string, identity?: ProviderIdentityContext): string;

  isConfigured(): boolean { return true; }

  async healthCheck(): Promise<ProviderHealth> {
    return {
      id: this.id,
      name: this.name,
      status: 'PARTIAL',
      transport_status: 'NOT_TESTED',
      player_data_status: 'NOT_SUPPORTED',
      integration_type: this.integration_type,
      source_role: this.source_role,
      requires_auth: false,
      is_configured: true,
      latency_ms: 0,
      last_fetched_at: null,
      last_error: this.reason,
      reliability_score: this.default_reliability,
      description: this.reason,
      endpoint_url: this.endpoint_url,
      raw_field_count: 0,
      canonical_metric_count: 0,
      unmapped_fields: [],
    };
  }

  async fetchPlayerData(steamId: string, _signal?: AbortSignal, identity?: ProviderIdentityContext): Promise<ProviderFetchResult> {
    const url = this.playerUrl(steamId, identity);
    return {
      provider_id: this.id,
      provider_name: this.name,
      status: 'PARTIAL',
      transport_status: 'NOT_TESTED',
      player_data_status: 'NOT_SUPPORTED',
      latency_ms: 0,
      fetched_at: new Date().toISOString(),
      raw_profile: { profile_url: url },
      metrics: [],
      matches: [],
      raw_field_count: 1,
      canonical_metric_count: 0,
      raw_payload_sanitized: {
        profile_url: url,
        integration_note: this.reason,
        identity_used: {
          steam_id64: steamId,
          steam_account_id: identity?.steam_account_id,
          steam_vanity: identity?.steam_vanity,
          faceit_nickname: identity?.faceit_nickname,
        },
      },
      unmapped_fields: [],
      error: this.reason,
      source_role: this.source_role,
      data_coverage: 0,
    };
  }
}

export class FPSHeavenProviderAdapter extends ReferenceProvider {
  readonly id = 'fpsheaven' as const;
  readonly name = 'FPSHeaven CS2 Report';
  readonly endpoint_url = 'https://fpsheaven.com/pages/cs2report';
  readonly default_reliability = 0.78;
  readonly reason = 'The public report route can be opened directly, but the actual scan/report workflow requires an interactive authenticated browser session. The hub links to the exact player target and does not automate login-protected actions.';
  playerUrl(steamId: string, identity?: ProviderIdentityContext) {
    const target = identity?.steam_vanity || steamId;
    return `${this.endpoint_url}?target=${encodeURIComponent(target)}`;
  }
}

export class ScopeProviderAdapter extends ReferenceProvider {
  readonly id = 'scope' as const;
  readonly name = 'Scope.gg';
  readonly endpoint_url = 'https://app.scope.gg';
  readonly default_reliability = 0.88;
  readonly reason = 'Scope profile links use the Steam account ID (SteamID3 account number), which is derived losslessly from SteamID64. Automated Scope telemetry is not scraped from private/internal APIs; relay observations retain origin=Scope.';
  playerUrl(steamId: string, identity?: ProviderIdentityContext) {
    const accountId = identity?.steam_account_id;
    return accountId ? `https://app.scope.gg/profile/${accountId}?utm_source=url` : this.endpoint_url;
  }
}

export class CSGrindProviderAdapter extends ReferenceProvider {
  readonly id = 'csgrind' as const;
  readonly name = 'CSGrind';
  readonly endpoint_url = 'https://csgrind.com';
  readonly default_reliability = 0.7;
  readonly reason = 'CSGrind exposes a direct Steam-vanity profile page and states it uses FACEIT and Leetify data. The hub opens the exact profile but does not treat it as an independent data source unless stable public fields are returned.';
  playerUrl(steamId: string, identity?: ProviderIdentityContext) {
    const id = identity?.steam_vanity || steamId;
    return `https://csgrind.com/id/${encodeURIComponent(id)}/`;
  }
}

export class TrackBansProviderAdapter extends ReferenceProvider {
  readonly id = 'trackbans' as const;
  readonly name = 'TrackBans AI Cheater Detection';
  readonly endpoint_url = 'https://trackbans.com/cs2-ai-cheater-detection/';
  readonly default_reliability = 0.72;
  readonly reason = 'TrackBans currently exposes an interactive Steam-profile analyzer and may enter maintenance mode. The result is not encoded in a stable player URL and no supported public API is integrated, so the hub never fabricates a TrackBans probability.';
  playerUrl() { return this.endpoint_url; }
}

export class FaceitToolsProviderAdapter extends ReferenceProvider {
  readonly id = 'faceittools' as const;
  readonly name = 'faceit.tools';
  readonly endpoint_url = 'https://faceit.tools';
  readonly default_reliability = 0.76;
  readonly reason = 'FACEIT.TOOLS accepts SteamID64/Steam username interactively, but no stable direct-result URL or public API contract is verified. Official FACEIT Data API remains the authoritative automated source.';
  playerUrl() { return this.endpoint_url; }
}

export class FullBuyProviderAdapter extends ReferenceProvider {
  readonly id = 'fullbuy' as const;
  readonly name = 'FullBuy inventory';
  readonly endpoint_url = 'https://fullbuy.gg';
  readonly default_reliability = 0.78;
  readonly reason = 'FullBuy exposes a direct public inventory route for a SteamID64. Inventory valuation is separate from skill/integrity metrics, so it is retained as account/economy context and link-out rather than mixed into gameplay scoring.';
  playerUrl(steamId: string) { return `https://fullbuy.gg/inventory/${steamId}/items`; }
}

export class CS2TrackerProviderAdapter extends ReferenceProvider {
  readonly id = 'cs2tracker' as const;
  readonly name = 'CS2Tracker';
  readonly endpoint_url = 'https://cs2tracker.gg';
  readonly default_reliability = 0.72;
  readonly reason = 'The profile route is vanity-based. The exact player link is generated from the canonical Steam vanity when available; no stable public API is assumed.';
  playerUrl(steamId: string, identity?: ProviderIdentityContext) {
    const id = identity?.steam_vanity || steamId;
    return `https://cs2tracker.gg/stats/${encodeURIComponent(id)}`;
  }
}

export class CCStatsProviderAdapter extends ReferenceProvider {
  readonly id = 'ccstats' as const;
  readonly name = 'CCStats';
  readonly endpoint_url = 'https://ccstats.net';
  readonly default_reliability = 0.65;
  readonly reason = 'The supplied profile pattern is vanity-based. The hub builds the exact link but does not claim automated telemetry when the public route is unavailable or returns no stable player data.';
  playerUrl(steamId: string, identity?: ProviderIdentityContext) {
    const id = identity?.steam_vanity || steamId;
    return `https://ccstats.net/id/${encodeURIComponent(id)}/`;
  }
}
