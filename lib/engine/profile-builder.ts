// CS2 Unified Player Profile Builder
// Aggregates real provider observations, preserves provenance and runs confidence-gated heuristics.

import { liveQueriesEnabled, validLookup, LIVE_DISABLED } from './query-policy';
import { IdentityResolver } from './identity-resolver';
import { ProviderRegistry } from './providers/registry';
import { StatisticsAggregator } from './aggregator';
import { SkillEngine } from './skill-engine';
import { RankPredictor } from './rank-predictor';
import { SmurfDetector } from './smurf-detector';
import { IntegrityEngine } from './integrity-engine';
import { confirmedBoolean, banStatuses } from './ban-status';
import { originKey } from './metric-policy';
import {
  CanonicalMetricId,
  ExternalSignal,
  MatchSummary,
  RawMetricValue,
  SourceLineageSummary,
  UnifiedPlayerProfile,
} from '@/lib/types/player';
import { ProviderFetchResult } from './providers/types';

const profileCache = new Map<string, { profile: UnifiedPlayerProfile; cachedAt: number }>();

function getCacheTtlMs(): number {
  const seconds = Number(process.env.PROVIDER_CACHE_TTL_SECONDS ?? 900);
  if (!Number.isFinite(seconds) || seconds < 0) return 15 * 60 * 1000;
  return Math.min(seconds, 24 * 60 * 60) * 1000;
}

function finiteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value.replace(/,/g, ''));
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function isPlayerDataResult(result: ProviderFetchResult): boolean {
  return result.player_data_status === 'DATA_AVAILABLE' || result.player_data_status === 'PARTIAL_DATA';
}

function buildPremierTier(rating: number | null): string {
  if (rating === null || rating <= 0) return 'Unranked / In Placement';
  if (rating >= 30000) return '30,000+';
  if (rating >= 25000) return '25,000 - 29,999';
  if (rating >= 20000) return '20,000 - 24,999';
  if (rating >= 15000) return '15,000 - 19,999';
  if (rating >= 10000) return '10,000 - 14,999';
  if (rating >= 5000) return '5,000 - 9,999';
  return '1 - 4,999';
}

function mergeMatches(results: ProviderFetchResult[]): MatchSummary[] {
  const all = results
    .filter(isPlayerDataResult)
    .flatMap((result) => result.matches ?? [])
    .filter((match) => Boolean(match.match_id));

  const byIdentity = new Map<string, MatchSummary>();
  for (const match of all) {
    // Prefer a stable source+id key. If two providers expose the same platform match id,
    // keeping both is still useful because provider values can differ.
    const key = `${match.source}:${match.match_id}`;
    if (!byIdentity.has(key)) byIdentity.set(key, match);
  }

  return Array.from(byIdentity.values())
    .sort((a, b) => {
      const aTime = Date.parse(a.played_at);
      const bTime = Date.parse(b.played_at);
      return (Number.isFinite(bTime) ? bTime : 0) - (Number.isFinite(aTime) ? aTime : 0);
    })
    .slice(0, 50);
}

function calculateOverallDataConfidence(
  metrics: Record<CanonicalMetricId, ReturnType<typeof StatisticsAggregator.aggregateSingleMetric>>,
  observedMetricCount: number,
  supportedMetricCount: number,
  _results: ProviderFetchResult[]
): number {
  const observed = Object.values(metrics).filter((metric) => metric.source_count > 0);
  const averageMetricConfidence = observed.length
    ? observed.reduce((sum, metric) => sum + metric.confidence, 0) / observed.length
    : 0;

  const metricCoverage = supportedMetricCount > 0
    ? observedMetricCount / supportedMetricCount
    : 0;

  if (!observed.length) {
    return 0;
  }

  const score = averageMetricConfidence * 0.75 + metricCoverage * 0.25;
  return Number(Math.min(0.95, Math.max(0, score)).toFixed(2));
}


function collectExternalSignals(results: ProviderFetchResult[]): ExternalSignal[] {
  const signals: ExternalSignal[] = [];
  const seen = new Set<string>();
  for (const result of results) {
    const rawSignals = result.raw_profile.external_signals;
    if (!Array.isArray(rawSignals)) continue;
    for (const item of rawSignals) {
      if (!item || typeof item !== 'object') continue;
      const signal = item as ExternalSignal;
      const key = `${signal.provider}:${signal.label}:${String(signal.value)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      signals.push(signal);
    }
  }
  return signals;
}

function buildSourceLineage(results: ProviderFetchResult[]): SourceLineageSummary[] {
  return results.map((result) => {
    const originKeys = Array.from(new Set(result.metrics.map(originKey)));
    return {
      provider: result.provider_id,
      source_role: result.source_role,
      origin_keys: originKeys,
      observed_metric_count: result.metrics.length,
      aggregation_eligible_count: result.metrics.filter((metric) => metric.aggregation_allowed !== false).length,
      note: result.source_role === 'RELAY'
        ? 'Relay values preserve their upstream origin key so duplicate observations are not counted as independent evidence.'
        : result.source_role === 'DIRECT'
          ? 'Direct provider observation.'
          : result.source_role === 'EXTERNAL_SCORE'
            ? 'External heuristic/reputation signal kept separate from gameplay metrics.'
            : 'Reference/link-only provider; no automated telemetry was used.',
    };
  });
}

export class ProfileBuilder {
  public static async buildProfile(input: string, forceRefresh = false): Promise<UnifiedPlayerProfile> {
    if (!liveQueriesEnabled()) throw new Error(LIVE_DISABLED);
    if (!validLookup(input)) throw new Error('Invalid lookup input');
    const resolution = await IdentityResolver.resolve(input);
    const steamId = resolution.canonical_steam_id;

    if (!steamId) {
      throw new Error(
        `Unable to resolve player identity for "${input}". Provide a valid SteamID64, Steam profile URL or a resolvable FACEIT identity.`
      );
    }

    if (!forceRefresh) {
      const cached = profileCache.get(steamId);
      const cachedContainsLeetifyData = cached?.profile.source_lineage.some(
        (source) => source.origin_keys.some((origin) => origin.toLowerCase() === 'leetify')
      );
      if (cached && !cachedContainsLeetifyData && Date.now() - cached.cachedAt < getCacheTtlMs()) return cached.profile;
    }

    const registry = ProviderRegistry.getInstance();
    const { results, healthStatuses } = await registry.queryAllProviders(steamId);

    // Identity fields deliberately prefer authoritative / identity-specific providers.
    const steamResult = results.find((result) => result.provider_id === 'steam' && isPlayerDataResult(result));
    const faceitResult = results.find((result) => result.provider_id === 'faceit' && isPlayerDataResult(result));
    const leetifyResult = results.find((result) => result.provider_id === 'leetify' && isPlayerDataResult(result));

    const fallbackDataResult = results.find(isPlayerDataResult);
    const steamRaw = steamResult?.raw_profile ?? {};
    const faceitRaw = faceitResult?.raw_profile ?? {};
    const leetifyRaw = leetifyResult?.raw_profile ?? {};
    const fallbackRaw = fallbackDataResult?.raw_profile ?? {};

    const nickname =
      nonEmptyString(steamRaw.nickname) ??
      nonEmptyString(resolution.nickname) ??
      nonEmptyString(faceitRaw.nickname) ??
      nonEmptyString(leetifyRaw.nickname) ??
      nonEmptyString(fallbackRaw.nickname) ??
      `Player ${steamId.slice(-4)}`;

    const avatarUrl =
      nonEmptyString(steamRaw.avatar_url) ??
      nonEmptyString(faceitRaw.avatar_url) ??
      nonEmptyString(resolution.avatar_url) ??
      '';

    // The canonical profile URL must remain the Steam identity URL. Provider-specific URLs are available in RAW SOURCES.
    const profileUrl =
      nonEmptyString(steamRaw.profile_url) ??
      `https://steamcommunity.com/profiles/${steamId}`;

    const accountCreatedAt = nonEmptyString(steamRaw.account_created_at);
    let accountAgeYears: number | null = null;
    if (accountCreatedAt) {
      const timestamp = Date.parse(accountCreatedAt);
      if (Number.isFinite(timestamp)) {
        accountAgeYears = Number(((Date.now() - timestamp) / (365.25 * 24 * 60 * 60 * 1000)).toFixed(1));
      }
    }

    const steamLevel = finiteNumber(steamRaw.steam_level);
    const cs2Hours = finiteNumber(steamRaw.cs2_hours);
    const countryCode =
      nonEmptyString(steamRaw.country_code) ??
      nonEmptyString(faceitRaw.country_code) ??
      null;

    const premierCandidates = [
      finiteNumber(leetifyRaw.premier_rating),
      ...results.map((result) => finiteNumber(result.raw_profile.premier_rating)),
    ].filter((value): value is number => value !== null && value > 0);
    const premierRating = premierCandidates.length ? premierCandidates[0] : null;

    const faceitElo = finiteNumber(faceitRaw.faceit_elo) ?? finiteNumber(leetifyRaw.faceit_elo);
    const faceitLevel = finiteNumber(faceitRaw.faceit_level) ?? finiteNumber(leetifyRaw.faceit_level);
    const faceitId = nonEmptyString(faceitRaw.faceit_id);
    const faceitNickname = nonEmptyString(faceitRaw.nickname);

    const realMatchCounts = results
      .filter(isPlayerDataResult)
      .map((result) => finiteNumber(result.raw_profile.total_matches))
      .filter((value): value is number => value !== null && value >= 0);
    const totalMatchesCount = realMatchCounts.length ? Math.max(...realMatchCounts) : null;

    const vacBanned = confirmedBoolean(steamResult?.raw_profile.vac_banned);
    const communityBanned = confirmedBoolean(steamResult?.raw_profile.community_banned);
    const faceitBanned = confirmedBoolean(faceitResult?.raw_profile.faceit_banned);

    const allRawMetrics: RawMetricValue[] = results
      .filter(isPlayerDataResult)
      .flatMap((result) => result.metrics);

    const unifiedMetrics = StatisticsAggregator.aggregateAll(allRawMetrics);
    const analysisMetrics = StatisticsAggregator.aggregateForAnalysis(allRawMetrics);
    const metricEntries = Object.values(unifiedMetrics);
    const supportedMetricCount = metricEntries.length;
    const observedMetricCount = metricEntries.filter(
      (metric) => metric.source_count > 0 && metric.display_value !== 'N/A'
    ).length;
    const coveragePercentage = supportedMetricCount
      ? Math.round((observedMetricCount / supportedMetricCount) * 100)
      : 0;

    const activeDataProviders = results.filter(isPlayerDataResult);
    const availableCount = activeDataProviders.length;
    // Link-only REFERENCE entries are visible in diagnostics but are not automated feeds.
    const totalQueried = results.filter((result) => result.source_role !== 'REFERENCE').length;

    // Context used for heuristics must not be taken from display-only relays or Leetify.
    const analyticalPremier = finiteNumber(faceitRaw.premier_rating) ?? finiteNumber(steamRaw.premier_rating);
    const analyticalElo = finiteNumber(faceitRaw.faceit_elo);
    const analyticalLevel = finiteNumber(faceitRaw.faceit_level);
    const analyticalMatches = finiteNumber(faceitRaw.total_matches) ?? finiteNumber(steamRaw.total_matches);
    const skillReport = SkillEngine.analyzeSkill(analysisMetrics, analyticalPremier, analyticalElo);
    const rankPrediction = RankPredictor.predictRank(
      analysisMetrics,
      analyticalPremier,
      analyticalElo,
      analyticalLevel
    );
    const smurfReport = SmurfDetector.analyzeSmurfProbability(
      analysisMetrics,
      accountAgeYears,
      cs2Hours,
      analyticalMatches,
      analyticalPremier,
      rankPrediction.analysis_status === 'INSUFFICIENT_DATA' ? null : rankPrediction.expected_premier,
      skillReport.analysis_status === 'INSUFFICIENT_DATA' ? null : skillReport.heuristic_skill_index
    );
    const integrityReport = IntegrityEngine.analyzeIntegrity(
      analysisMetrics,
      vacBanned,
      communityBanned,
      faceitBanned,
      0
    );

    const matches = mergeMatches(results);
    // History requires persistent snapshots collected over time. Never synthesize historical progression in live mode.
    const historySnapshots: UnifiedPlayerProfile['history_snapshots'] = [];

    const overallConfidence = calculateOverallDataConfidence(
      unifiedMetrics,
      observedMetricCount,
      supportedMetricCount,
      results
    );
    const externalSignals = collectExternalSignals(results);
    const sourceLineage = buildSourceLineage(results);

    const profile: UnifiedPlayerProfile = {
      steam_id: steamId,
      canonical_id: steamId,
      nickname,
      avatar_url: avatarUrl,
      profile_url: profileUrl,
      country_code: countryCode,
      account_created_at: accountCreatedAt,
      account_age_years: accountAgeYears,
      steam_level: steamLevel,
      cs2_hours: cs2Hours,
      total_cs2_matches: totalMatchesCount,
      premier_rating: premierRating,
      premier_rank_tier: buildPremierTier(premierRating),
      faceit_id: faceitId,
      faceit_nickname: faceitNickname,
      faceit_level: faceitLevel,
      faceit_elo: faceitElo,
      vac_banned: vacBanned,
      community_banned: communityBanned,
      faceit_banned: faceitBanned,
      ban_statuses: banStatuses(vacBanned, communityBanned, faceitBanned),
      available_sources_count: availableCount,
      total_queried_sources_count: totalQueried,
      observed_metric_count: observedMetricCount,
      supported_metric_count: supportedMetricCount,
      data_coverage_percentage: coveragePercentage,
      overall_data_confidence: overallConfidence,
      fetched_at: new Date().toISOString(),
      is_demo_mode: false,
      unified_metrics: unifiedMetrics,
      skill_report: skillReport,
      rank_prediction: rankPrediction,
      smurf_report: smurfReport,
      integrity_report: integrityReport,
      matches,
      history_snapshots: historySnapshots,
      provider_statuses: healthStatuses,
      external_signals: externalSignals,
      source_lineage: sourceLineage,
    };

    // Leetify's developer guidelines ask integrations not to store API data.
    // Therefore profiles containing Leetify player data are never cached, even in process memory.
    const containsLeetifyData = results.some(result => result.provider_id === 'leetify' || result.source_role === 'RELAY' || result.metrics.some(metric => originKey(metric) === 'leetify'));
    if (!containsLeetifyData) {
      if (profileCache.size >= 128 && !profileCache.has(steamId)) {
        const oldest = profileCache.keys().next().value;
        if (oldest !== undefined) profileCache.delete(oldest);
      }
      profileCache.set(steamId, { profile, cachedAt: Date.now() });
    }
    return profile;
  }
}
