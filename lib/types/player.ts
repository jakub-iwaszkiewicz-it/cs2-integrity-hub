// CS2 Player Integrity Hub - Domain Models & Canonical Metric Types

export type IdentityResolutionState = 'CONFIRMED' | 'PROBABLE' | 'AMBIGUOUS' | 'NOT_FOUND';

export type InputType =
  | 'STEAMID64'
  | 'STEAM_ID'
  | 'STEAM_ID3'
  | 'STEAM_PROFILE_URL'
  | 'STEAM_VANITY_URL'
  | 'FACEIT_PROFILE_URL'
  | 'FACEIT_NICKNAME'
  | 'CSSTATS_URL'
  | 'LEETIFY_URL'
  | 'PROVIDER_STEAMID_URL'
  | 'PROVIDER_VANITY_URL'
  | 'SCOPE_PROFILE_URL'
  | 'SMURFSCANNER_URL'
  | 'UNKNOWN';

export interface IdentityResolution {
  input_raw: string;
  detected_type: InputType;
  canonical_steam_id: string;
  provider: 'steam' | 'faceit' | 'leetify' | 'csstats' | 'manual';
  provider_player_id: string;
  nickname: string;
  avatar_url: string;
  profile_url: string;
  resolution_method: string;
  confidence: number;
  state: IdentityResolutionState;
  resolved_at: string;
  aliases: string[];
}

export type ProviderId =
  | 'steam'
  | 'faceit'
  | 'leetify'
  | 'csstats'
  | 'csrep'
  | 'csst'
  | 'cswatch'
  | 'fpsheaven'
  | 'profilepeek'
  | 'scope'
  | 'csninja'
  | 'reported'
  | 'csgrind'
  | 'steamsets'
  | 'trackbans'
  | 'faceittools'
  | 'smurfscanner'
  | 'cscheck'
  | 'zerostrike'
  | 'fullbuy'
  | 'cs2tracker'
  | 'ccstats'
  | 'sandbox-a'
  | 'sandbox-b'
  | 'sandbox-relay';

export type TransportStatus =
  | 'CONNECTED'
  | 'ERROR'
  | 'TIMEOUT'
  | 'RATE_LIMITED'
  | 'AUTH_REQUIRED'
  | 'OFFLINE'
  | 'NOT_TESTED';

export type PlayerDataStatus =
  | 'DATA_AVAILABLE'
  | 'PARTIAL_DATA'
  | 'NO_PLAYER_DATA'
  | 'PRIVATE'
  | 'NOT_SUPPORTED'
  | 'INTEGRATION_UNAVAILABLE';

export type SourceRole = 'DIRECT' | 'RELAY' | 'EXTERNAL_SCORE' | 'REFERENCE';

export type ProviderStatus =
  | 'AVAILABLE'
  | 'AUTH_REQUIRED'
  | 'RATE_LIMITED'
  | 'PARTIAL'
  | 'UNAVAILABLE'
  | 'ERROR'
  | 'STALE';

export interface ProviderHealth {
  id: ProviderId;
  name: string;
  status: ProviderStatus;
  transport_status: TransportStatus;
  player_data_status: PlayerDataStatus;
  integration_type: 'OFFICIAL_API' | 'PUBLIC_ENDPOINT' | 'PUBLIC_RELAY' | 'COMMUNITY_FEED' | 'LINK_OUT';
  source_role: SourceRole;
  requires_auth: boolean;
  is_configured: boolean;
  latency_ms: number;
  last_fetched_at: string | null;
  last_error: string | null;
  reliability_score: number;
  description: string;
  endpoint_url: string;
  profile_url?: string;
  raw_field_count?: number;
  canonical_metric_count?: number;
  raw_payload_sanitized?: Record<string, unknown>;
  unmapped_fields?: string[];
}

export type CanonicalMetricId =
  | 'aim_score'
  | 'positioning_score'
  | 'utility_score'
  | 'leetify_rating'
  | 'opening_rating'
  | 'clutch_rating'
  | 'win_rate'
  | 'accuracy_percentage'
  | 'head_accuracy_percentage'
  | 'adr'
  | 'kd_ratio'
  | 'kast_percentage'
  | 'headshot_percentage'
  | 'rating'
  | 'reaction_time_ms'
  | 'time_to_damage_ms'
  | 'crosshair_placement'
  | 'opening_kill_rate'
  | 'opening_duel_win_rate'
  | 'clutch_rate'
  | 'utility_damage_per_round'
  | 'he_damage_per_grenade'
  | 'flash_assists'
  | 'enemies_flashed_per_round'
  | 'enemies_flashed_per_flashbang'
  | 'counter_strafing'
  | 'spray_control'
  | 'impact_rating'
  | 'first_bullet_accuracy'
  | 'trade_kill_rate'
  | 'survival_rate'
  | 'multi_kill_rate'
  | 'damage_difference_per_round';

export interface RawMetricValue {
  metric_id: CanonicalMetricId;
  provider: ProviderId;
  provider_name: string;
  raw_name: string;
  raw_value: number;
  raw_scale: { min: number; max: number };
  normalized_value: number;
  unit: string;
  sample_size: number | null;
  match_window: 'last_5' | 'last_10' | 'last_20' | 'last_30' | 'recent_season' | 'lifetime' | 'unknown';
  fetched_at: string;
  source_reliability: number;
  methodology_compatibility: number;
  confidence: number;
  aggregation_allowed?: boolean;
  analysis_allowed?: boolean;
  independence_key?: string;
  source_origin?: string;
  aggregation_note?: string;
  raw_payload_preview?: string;
}

export type AggregationMethod =
  | 'simple_mean'
  | 'weighted_mean'
  | 'median'
  | 'single_source'
  | 'no_aggregation';

export type AgreementLevel = 'NOT_APPLICABLE' | 'VERY_HIGH' | 'HIGH' | 'MEDIUM' | 'LOW' | 'CONFLICT';

export interface UnifiedMetric {
  metric_id: CanonicalMetricId;
  label: string;
  category: 'mechanics' | 'combat' | 'round_impact' | 'utility' | 'positioning';
  value: number;
  display_value: string;
  unit: string;
  scale: { min: number; max: number; standard_good: number };
  confidence: number;
  aggregation_method: AggregationMethod;
  source_count: number;
  independent_source_count: number;
  aggregation_source_count: number;
  source_agreement: AgreementLevel;
  dispersion: number;
  has_conflict: boolean;
  conflict_description?: string;
  calculation_formula?: string;
  sources: RawMetricValue[];
}

export interface EvidenceItem {
  id: string;
  title: string;
  description: string;
  metric?: CanonicalMetricId;
  observed_value?: string | number;
  expected_range?: string;
  deviation?: string;
  source?: string;
  weight: number;
  confidence: number;
  direction: 'SUPPORTING' | 'CONTRADICTING' | 'NEUTRAL';
}

export type AnalysisStatus = 'AVAILABLE' | 'PARTIAL' | 'INSUFFICIENT_DATA';

export type SkillClassification =
  | 'Below Expected'
  | 'Expected'
  | 'Rank Context Unavailable'
  | 'Above Expected'
  | 'Significantly Above Expected'
  | 'Insufficient Data';

export interface SkillReport {
  analysis_status: AnalysisStatus;
  based_on_metrics: CanonicalMetricId[];
  skill_score: number;
  /** @deprecated Not a population percentile. */
  skill_percentile: number;
  heuristic_skill_index: number | null;
  confidence: number;
  classification: SkillClassification;
  rank_baseline_premier: number;
  rank_fit_delta: number | null;
  mechanics_score: number | null;
  combat_score: number | null;
  game_sense_score: number | null;
  utility_score: number | null;
  consistency_score: number | null;
  supporting_evidence: EvidenceItem[];
  contradicting_evidence: EvidenceItem[];
  model_version: string;
  calculated_at: string;
}

export interface RankPredictionReport {
  analysis_status: AnalysisStatus;
  based_on_metrics: CanonicalMetricId[];
  current_premier: number | null;
  expected_premier: number | null;
  premier_delta: number | null;
  current_faceit_elo: number | null;
  current_faceit_level: number | null;
  expected_faceit_elo: number | null;
  expected_faceit_level: number | null;
  faceit_delta: number | null;
  confidence: number;
  rank_bucket: string;
  supporting_evidence: EvidenceItem[];
  contradicting_evidence: EvidenceItem[];
  model_version: string;
}

export type SmurfClassification = 'Low Evidence' | 'Moderate Pattern Score' | 'Elevated Pattern Score' | 'High Pattern Score' | 'Insufficient Data';

export type SmurfHypothesis =
  | 'ALTERNATE ACCOUNT PATTERN'
  | 'RANK MISMATCH'
  | 'NO CLEAR PATTERN'
  | 'RETURNING PLAYER'
  | 'NEW ACCOUNT WITH PRIOR EXPERIENCE'
  | 'INSUFFICIENT DATA';

export interface SmurfReport {
  analysis_status: AnalysisStatus;
  /** @deprecated Not a probability. */
  smurf_probability: number;
  alternate_account_pattern_score: number | null;
  classification: SmurfClassification;
  hypothesis: SmurfHypothesis;
  confidence: number;
  account_age_years: number | null;
  cs2_hours: number | null;
  total_matches: number | null;
  rapid_progression_detected: boolean;
  mechanics_rank_mismatch: boolean;
  supporting_evidence: EvidenceItem[];
  contradicting_evidence: EvidenceItem[];
  model_version: string;
}

export type IntegrityClassification =
  | 'Nominal'
  | 'Minor Statistical Outlier'
  | 'Elevated Anomaly Indicator'
  | 'Substantial Discrepancy'
  | 'Insufficient Data';

export interface SuspiciousEvent {
  id: string;
  round: number;
  timestamp: string;
  event_type:
    | 'PRE_VISIBILITY_TRACKING'
    | 'IMPOSSIBLE_REACTION_TIME'
    | 'ANGULAR_ACCELERATION_SNAP'
    | 'RECOIL_VARIANCE_ABNORMAL'
    | 'STATISTICAL_CROSSHAIR_ANOMALY';
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  confidence: number;
  description: string;
  metrics: Record<string, number | string>;
  context: string;
}

export type BanStatus = 'BANNED' | 'NOT_BANNED' | 'UNKNOWN';
export interface BanStatuses { vac: BanStatus; community: BanStatus; faceit: BanStatus; }

export interface IntegrityReport {
  analysis_status: AnalysisStatus;
  anomaly_score: number | null;
  classification: IntegrityClassification;
  confidence: number;
  vac_banned: boolean | null;
  community_banned: boolean | null;
  economy_banned: boolean | null;
  faceit_banned: boolean | null;
  ban_statuses: BanStatuses;
  ban_details?: string;
  demo_coverage_rounds: number;
  statistical_aim_anomaly: number | null;
  vision_anomaly: number | null;
  consistency_anomaly: number | null;
  supporting_evidence: EvidenceItem[];
  contradicting_evidence: EvidenceItem[];
  suspicious_events: SuspiciousEvent[];
  model_version: string;
}


export interface ExternalSignal {
  provider: ProviderId;
  provider_name: string;
  label: string;
  value: number | string;
  unit?: string;
  confidence: number;
  source_url: string;
  disclaimer: string;
  observed_at: string;
}

export interface SourceLineageSummary {
  provider: ProviderId;
  source_role: SourceRole;
  origin_keys: string[];
  observed_metric_count: number;
  aggregation_eligible_count: number;
  note: string;
}

export interface MatchSummary {
  match_id: string;
  source: ProviderId;
  map: string;
  mode: 'premier' | 'faceit' | 'competitive' | 'custom';
  played_at: string;
  result: 'WIN' | 'LOSS' | 'TIE' | 'UNKNOWN';
  score: string;
  kills: number | null;
  deaths: number | null;
  assists: number | null;
  adr: number | null;
  kd_ratio: number | null;
  kast: number | null;
  hs_percentage: number | null;
  rating: number | null;
  skill_score: number | null;
  integrity_anomaly_score: number | null;
}

export interface PlayerSnapshot {
  snapshot_id: string;
  captured_at: string;
  premier_rating: number | null;
  faceit_elo: number | null;
  skill_score: number | null;
  aim_score: number | null;
  adr: number | null;
  kd_ratio: number | null;
  kast: number | null;
  smurf_probability: number | null;
  integrity_anomaly: number | null;
  expected_premier: number | null;
}

export interface UnifiedPlayerProfile {
  steam_id: string;
  canonical_id: string;
  nickname: string;
  avatar_url: string;
  profile_url: string;
  country_code: string | null;
  account_created_at: string | null;
  account_age_years: number | null;
  steam_level: number | null;
  cs2_hours: number | null;
  total_cs2_matches: number | null;
  premier_rating: number | null;
  premier_rank_tier: string;
  faceit_id: string | null;
  faceit_nickname: string | null;
  faceit_level: number | null;
  faceit_elo: number | null;
  vac_banned: boolean | null;
  community_banned: boolean | null;
  faceit_banned: boolean | null;
  ban_statuses: BanStatuses;

  available_sources_count: number;
  total_queried_sources_count: number;
  observed_metric_count: number;
  supported_metric_count: number;
  data_coverage_percentage: number;
  overall_data_confidence: number;
  fetched_at: string;
  is_demo_mode: boolean;

  unified_metrics: Record<CanonicalMetricId, UnifiedMetric>;
  skill_report: SkillReport;
  rank_prediction: RankPredictionReport;
  smurf_report: SmurfReport;
  integrity_report: IntegrityReport;
  matches: MatchSummary[];
  history_snapshots: PlayerSnapshot[];
  provider_statuses: ProviderHealth[];
  external_signals: ExternalSignal[];
  source_lineage: SourceLineageSummary[];
}
