// Expected rank heuristic using observed metrics only.
// This is explicitly not a trained/calibrated ML model.

import { CanonicalMetricId, UnifiedMetric, RankPredictionReport, EvidenceItem } from '@/lib/types/player';

const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));

import { analyticalMetricUsable, independentAnalysisCount } from './metric-policy';

function observed(metrics: Record<CanonicalMetricId, UnifiedMetric>, id: CanonicalMetricId): UnifiedMetric | null {
  const metric = metrics[id];
  return analyticalMetricUsable(metric) ? metric : null;
}

function eloToLevel(elo: number): number {
  if (elo >= 2001) return 10;
  if (elo >= 1751) return 9;
  if (elo >= 1531) return 8;
  if (elo >= 1351) return 7;
  if (elo >= 1201) return 6;
  if (elo >= 1051) return 5;
  if (elo >= 901) return 4;
  if (elo >= 751) return 3;
  if (elo >= 501) return 2;
  return 1;
}

export class RankPredictor {
  public static readonly MODEL_VERSION = 'cs2-rank-heuristic-v2.1';

  public static predictRank(
    metrics: Record<CanonicalMetricId, UnifiedMetric>,
    currentPremier: number | null,
    currentFaceitElo: number | null,
    currentFaceitLevel: number | null
  ): RankPredictionReport {
    const features: Array<{ id: CanonicalMetricId; score: number; weight: number }> = [];

    const adr = observed(metrics, 'adr');
    const kd = observed(metrics, 'kd_ratio');
    const kast = observed(metrics, 'kast_percentage');
    const aim = observed(metrics, 'aim_score');
    const positioning = observed(metrics, 'positioning_score');
    const winRate = observed(metrics, 'win_rate');
    const rating = observed(metrics, 'rating');
    const leetifyRating = observed(metrics, 'leetify_rating');

    if (adr) features.push({ id: 'adr', score: clamp(((adr.value - 50) / 60) * 100), weight: 0.25 });
    if (kd) features.push({ id: 'kd_ratio', score: clamp(((kd.value - 0.7) / 0.9) * 100), weight: 0.22 });
    if (kast) features.push({ id: 'kast_percentage', score: clamp(((kast.value - 55) / 27) * 100), weight: 0.14 });
    if (aim) features.push({ id: 'aim_score', score: clamp(aim.value), weight: 0.16 });
    if (positioning) features.push({ id: 'positioning_score', score: clamp(positioning.value), weight: 0.09 });
    if (winRate) features.push({ id: 'win_rate', score: clamp(((winRate.value - 35) / 30) * 100), weight: 0.06 });
    if (rating) features.push({ id: 'rating', score: clamp(((rating.value - 0.7) / 0.8) * 100), weight: 0.08 });
    if (leetifyRating) features.push({ id: 'leetify_rating', score: clamp(50 + leetifyRating.value * 5), weight: 0.08 });

    const basedOn = features.map((feature) => feature.id);
    const coreCount = ['adr', 'kd_ratio', 'kast_percentage', 'aim_score'].filter((id) => observed(metrics, id as CanonicalMetricId)).length;

    if (features.length < 3 || coreCount < 2) {
      return {
        analysis_status: 'INSUFFICIENT_DATA',
        based_on_metrics: basedOn,
        current_premier: currentPremier,
        expected_premier: null,
        premier_delta: null,
        current_faceit_elo: currentFaceitElo,
        current_faceit_level: currentFaceitLevel,
        expected_faceit_elo: null,
        expected_faceit_level: null,
        faceit_delta: null,
        confidence: 0,
        rank_bucket: 'Insufficient data',
        supporting_evidence: [],
        contradicting_evidence: [],
        model_version: this.MODEL_VERSION,
      };
    }

    const totalWeight = features.reduce((sum, feature) => sum + feature.weight, 0);
    const performanceScore = features.reduce((sum, feature) => sum + feature.score * feature.weight, 0) / totalWeight;

    // Heuristic map, deliberately bounded and confidence-capped because no training dataset is bundled.
    const expectedPremier = Math.round(clamp(1000 + performanceScore * 300, 1000, 33000));
    const expectedFaceitElo = Math.round(clamp(350 + performanceScore * 27, 350, 3300));
    const expectedFaceitLevel = eloToLevel(expectedFaceitElo);
    const premierDelta = currentPremier !== null ? expectedPremier - currentPremier : null;
    const faceitDelta = currentFaceitElo !== null ? expectedFaceitElo - currentFaceitElo : null;

    let rankBucket = 'Mid skill estimate';
    if (expectedPremier >= 25000) rankBucket = 'High skill estimate';
    else if (expectedPremier >= 18000) rankBucket = 'Upper-intermediate estimate';
    else if (expectedPremier < 8000) rankBucket = 'Developing skill estimate';

    const supporting: EvidenceItem[] = [];
    const contradicting: EvidenceItem[] = [];
    if (premierDelta !== null && premierDelta > 3000) supporting.push({
      id: 'rank-positive-delta', title: 'Observed output above current Premier rating', description: 'The heuristic estimate exceeds the current rating. This may indicate rank mismatch, recent improvement, sample bias, or an alternate account.', observed_value: currentPremier ?? undefined, expected_range: String(expectedPremier), deviation: `+${premierDelta}`, weight: 0.8, confidence: 0.62, direction: 'SUPPORTING',
    });
    if (premierDelta !== null && premierDelta < -3000) contradicting.push({
      id: 'rank-negative-delta', title: 'Observed output below current Premier rating', description: 'The heuristic estimate is below the current rating. Sample composition and role can materially affect this result.', observed_value: currentPremier ?? undefined, expected_range: String(expectedPremier), deviation: String(premierDelta), weight: 0.75, confidence: 0.6, direction: 'CONTRADICTING',
    });

    const metricConfidence = features.reduce((sum, feature) => sum + metrics[feature.id].confidence, 0) / features.length;
    const providerCount = independentAnalysisCount(features.map(feature => metrics[feature.id]));
    const status = features.length >= 6 ? 'AVAILABLE' : 'PARTIAL';
    const confidence = Math.min(status === 'AVAILABLE' ? 0.68 : 0.58, metricConfidence * 0.62 + Math.min(0.1, providerCount * 0.035));

    return {
      analysis_status: status,
      based_on_metrics: basedOn,
      current_premier: currentPremier,
      expected_premier: expectedPremier,
      premier_delta: premierDelta,
      current_faceit_elo: currentFaceitElo,
      current_faceit_level: currentFaceitLevel,
      expected_faceit_elo: expectedFaceitElo,
      expected_faceit_level: expectedFaceitLevel,
      faceit_delta: faceitDelta,
      confidence: Number(confidence.toFixed(2)),
      rank_bucket: rankBucket,
      supporting_evidence: supporting,
      contradicting_evidence: contradicting,
      model_version: this.MODEL_VERSION,
    };
  }
}
