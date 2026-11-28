// Provider Adapter Architecture Interfaces

import {
  ProviderId,
  ProviderStatus,
  TransportStatus,
  PlayerDataStatus,
  RawMetricValue,
  ProviderHealth,
  MatchSummary,
} from '@/lib/types/player';


export interface ProviderIdentityContext {
  steam_id64: string;
  steam_account_id: string;
  steam_vanity?: string;
  steam_persona_name?: string;
  faceit_nickname?: string;
}

export interface ProviderFetchResult {
  provider_id: ProviderId;
  provider_name: string;
  status: ProviderStatus;
  transport_status: TransportStatus;
  player_data_status: PlayerDataStatus;
  http_status?: number;
  latency_ms: number;
  fetched_at: string;
  raw_profile: {
    nickname?: string;
    avatar_url?: string;
    profile_url?: string;
    account_created_at?: string;
    steam_level?: number;
    cs2_hours?: number;
    premier_rating?: number;
    faceit_elo?: number;
    faceit_level?: number;
    vac_banned?: boolean | null;
    community_banned?: boolean | null;
    faceit_banned?: boolean | null;
    ban_count?: number;
    last_match_date?: string;
    [key: string]: any;
  };
  metrics: RawMetricValue[];
  matches?: MatchSummary[];
  raw_field_count: number;
  canonical_metric_count: number;
  raw_payload_sanitized?: Record<string, any>;
  unmapped_fields?: string[];
  error?: string;
  data_coverage: number; // 0.0 - 1.0 percentage of possible metrics found
  source_role: 'DIRECT' | 'RELAY' | 'EXTERNAL_SCORE' | 'REFERENCE';
}

export interface ProviderAdapter {
  readonly id: ProviderId;
  readonly name: string;
  readonly endpoint_url: string;
  readonly integration_type: 'OFFICIAL_API' | 'PUBLIC_ENDPOINT' | 'PUBLIC_RELAY' | 'COMMUNITY_FEED' | 'LINK_OUT';
  readonly source_role: 'DIRECT' | 'RELAY' | 'EXTERNAL_SCORE' | 'REFERENCE';
  readonly requires_auth: boolean;
  readonly default_reliability: number; // 0.0 - 1.0

  isConfigured(): boolean;
  healthCheck(): Promise<ProviderHealth>;
  fetchPlayerData(steamId: string, signal?: AbortSignal, identity?: ProviderIdentityContext): Promise<ProviderFetchResult>;
}
