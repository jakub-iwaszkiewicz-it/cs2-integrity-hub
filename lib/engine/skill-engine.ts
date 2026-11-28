// Explainable skill heuristic using only observed provider metrics.
// No missing metric is replaced with a synthetic average.

import { CanonicalMetricId, UnifiedMetric, SkillReport, SkillClassification, EvidenceItem } from '@/lib/types/player';

const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));

type WeightedPart = { score: number; weight: number; metric: CanonicalMetricId };

import { analyticalMetricUsable, independentAnalysisCount } from './metric-policy';

function observed(metrics: Record<CanonicalMetricId, UnifiedMetric>, id: CanonicalMetricId): UnifiedMetric | null {
  const metric = metrics[id];
  return analyticalMetricUsable(metric) ? metric : null;
}

function component(parts: WeightedPart[]): { score: number; metrics: CanonicalMetricId[] } {
  if (!parts.length) return { score: 0, metrics: [] };
  const totalWeight = parts.reduce((sum, part) => sum + part.weight, 0);
  const score = parts.reduce((sum, part) => sum + part.score * part.weight, 0) / totalWeight;
  return { score: clamp(score), metrics: parts.map((part) => part.metric) };
}

export class SkillEngine {
  public static readonly MODEL_VERSION = 'cs2-skill-heuristic-v2.1';

  public static analyzeSkill(
    metrics: Record<CanonicalMetricId, UnifiedMetric>,
    currentPremier: number | null,
    currentFaceitElo: number | null
  ): SkillReport {
    const aim = observed(metrics, 'aim_score');
    const counter = observed(metrics, 'counter_strafing');
    const crosshair = observed(metrics, 'crosshair_placement');
    const accuracy = observed(metrics, 'accuracy_percentage');
    const adr = observed(metrics, 'adr');
    const kd = observed(metrics, 'kd_ratio');
    const kast = observed(metrics, 'kast_percentage');
    const rating = observed(metrics, 'rating');
    const positioning = observed(metrics, 'positioning_score');
    const utility = observed(metrics, 'utility_score');
    const winRate = observed(metrics, 'win_rate');
    const openingRating = observed(metrics, 'opening_rating');

    const mechanics = component([
      ...(aim ? [{ score: clamp(aim.value), weight: 0.4, metric: 'aim_score' as const }] : []),
      ...(counter ? [{ score: clamp(counter.value), weight: 0.2, metric: 'counter_strafing' as const }] : []),
      ...(crosshair ? [{ score: clamp(100 - ((crosshair.value - 2) / 13) * 100), weight: 0.25, metric: 'crosshair_placement' as const }] : []),
      ...(accuracy ? [{ score: clamp(((accuracy.value - 15) / 30) * 100), weight: 0.15, metric: 'accuracy_percentage' as const }] : []),
    ]);

    const combat = component([
      ...(adr ? [{ score: clamp(((adr.value - 50) / 60) * 100), weight: 0.4, metric: 'adr' as const }] : []),
      ...(kd ? [{ score: clamp(((kd.value - 0.7) / 0.9) * 100), weight: 0.35, metric: 'kd_ratio' as const }] : []),
      ...(kast ? [{ score: clamp(((kast.value - 55) / 27) * 100), weight: 0.15, metric: 'kast_percentage' as const }] : []),
      ...(rating ? [{ score: clamp(((rating.value - 0.7) / 0.8) * 100), weight: 0.1, metric: 'rating' as const }] : []),
    ]);

    const gameSense = component([
      ...(positioning ? [{ score: clamp(positioning.value), weight: 0.5, metric: 'positioning_score' as const }] : []),
      ...(kast ? [{ score: clamp(((kast.value - 55) / 27) * 100), weight: 0.25, metric: 'kast_percentage' as const }] : []),
      ...(winRate ? [{ score: clamp(((winRate.value - 35) / 30) * 100), weight: 0.15, metric: 'win_rate' as const }] : []),
      ...(openingRating ? [{ score: clamp(50 + openingRating.value * 5), weight: 0.1, metric: 'opening_rating' as const }] : []),
    ]);

    const utilityComponent = component([
      ...(utility ? [{ score: clamp(utility.value), weight: 1, metric: 'utility_score' as const }] : []),
      ...(observed(metrics, 'utility_damage_per_round') ? [{ score: clamp((metrics.utility_damage_per_round.value / 30) * 100), weight: 0.4, metric: 'utility_damage_per_round' as const }] : []),
      ...(observed(metrics, 'enemies_flashed_per_round') ? [{ score: clamp((metrics.enemies_flashed_per_round.value / 2) * 100), weight: 0.3, metric: 'enemies_flashed_per_round' as const }] : []),
    ]);

    const consistency = component([
      ...(kast ? [{ score: clamp(((kast.value - 55) / 27) * 100), weight: 0.6, metric: 'kast_percentage' as const }] : []),
      ...(winRate ? [{ score: clamp(((winRate.value - 35) / 30) * 100), weight: 0.4, metric: 'win_rate' as const }] : []),
    ]);

    const components = [
      { value: mechanics.score, weight: 0.32, present: mechanics.metrics.length > 0 },
      { value: combat.score, weight: 0.38, present: combat.metrics.length > 0 },
      { value: gameSense.score, weight: 0.18, present: gameSense.metrics.length > 0 },
      { value: utilityComponent.score, weight: 0.07, present: utilityComponent.metrics.length > 0 },
      { value: consistency.score, weight: 0.05, present: consistency.metrics.length > 0 },
    ].filter((part) => part.present);

    const basedOn = Array.from(new Set([
      ...mechanics.metrics,
      ...combat.metrics,
      ...gameSense.metrics,
      ...utilityComponent.metrics,
      ...consistency.metrics,
    ]));

    const coreObserved = ['aim_score', 'adr', 'kd_ratio', 'kast_percentage', 'positioning_score']
      .filter((id) => observed(metrics, id as CanonicalMetricId)).length;

    const status = basedOn.length < 3 || coreObserved < 2
      ? 'INSUFFICIENT_DATA'
      : basedOn.length >= 6
        ? 'AVAILABLE'
        : 'PARTIAL';

    if (status === 'INSUFFICIENT_DATA' || !components.length) {
      return {
        analysis_status: 'INSUFFICIENT_DATA',
        based_on_metrics: basedOn,
        skill_score: 0,
        skill_percentile: 0,
        heuristic_skill_index: null,
        confidence: 0,
        classification: 'Insufficient Data',
        rank_baseline_premier: 0,
        rank_fit_delta: null,
        mechanics_score: mechanics.metrics.length ? Math.round(mechanics.score) : null,
        combat_score: combat.metrics.length ? Math.round(combat.score) : null,
        game_sense_score: gameSense.metrics.length ? Math.round(gameSense.score) : null,
        utility_score: utilityComponent.metrics.length ? Math.round(utilityComponent.score) : null,
        consistency_score: consistency.metrics.length ? Math.round(consistency.score) : null,
        supporting_evidence: [],
        contradicting_evidence: [],
        model_version: this.MODEL_VERSION,
        calculated_at: new Date().toISOString(),
      };
    }

    const componentWeight = components.reduce((sum, part) => sum + part.weight, 0);
    const skillScore = Math.round(components.reduce((sum, part) => sum + part.value * part.weight, 0) / componentWeight);
    const heuristicIndex = Math.round(clamp(100 / (1 + Math.exp(-0.075 * (skillScore - 55))), 1, 99));
    const rankBaselinePremier = Math.round(clamp(1200 + skillScore * 250 + Math.max(0, skillScore - 80) * 180, 1000, 33000));
    const rankFitDelta = currentPremier !== null && Number.isFinite(currentPremier) && currentPremier > 0 ? rankBaselinePremier - currentPremier : null;

    let classification: SkillClassification = 'Rank Context Unavailable';
    if (rankFitDelta !== null) {
      classification = 'Expected';
      if (rankFitDelta > 5000) classification = 'Significantly Above Expected';
      else if (rankFitDelta > 2200) classification = 'Above Expected';
      else if (rankFitDelta < -3500) classification = 'Below Expected';
    }

    const supportingEvidence: EvidenceItem[] = [];
    const contradictingEvidence: EvidenceItem[] = [];
    if (adr && adr.value >= 90) supportingEvidence.push({
      id: 'skill-adr-high', title: 'High observed ADR', description: 'Observed damage output is materially above the neutral baseline used by this heuristic.', metric: 'adr', observed_value: adr.display_value, weight: 0.8, confidence: adr.confidence, direction: 'SUPPORTING',
    });
    if (kd && kd.value >= 1.25) supportingEvidence.push({
      id: 'skill-kd-high', title: 'Strong observed K/D', description: 'The player maintains a positive fragging surplus in the available sample.', metric: 'kd_ratio', observed_value: kd.display_value, weight: 0.75, confidence: kd.confidence, direction: 'SUPPORTING',
    });
    if (aim && aim.value >= 84) supportingEvidence.push({
      id: 'skill-aim-high', title: 'High mechanical aim rating', description: 'A real provider reported a high aim score. This is one component, not a standalone skill verdict.', metric: 'aim_score', observed_value: aim.display_value, weight: 0.7, confidence: aim.confidence, direction: 'SUPPORTING',
    });
    if (adr && adr.value < 65) contradictingEvidence.push({
      id: 'skill-adr-low', title: 'Low observed ADR', description: 'Available damage output is below the neutral baseline used by the heuristic.', metric: 'adr', observed_value: adr.display_value, weight: 0.75, confidence: adr.confidence, direction: 'CONTRADICTING',
    });

    const observedConfidences = basedOn.map((id) => metrics[id].confidence).filter((value) => value > 0);
    const averageConfidence = observedConfidences.reduce((sum, value) => sum + value, 0) / Math.max(1, observedConfidences.length);
    const providerCount = independentAnalysisCount(basedOn.map(id => metrics[id]));
    const confidence = Math.min(status === 'AVAILABLE' ? 0.82 : 0.68, averageConfidence * 0.72 + Math.min(0.12, providerCount * 0.04));

    return {
      analysis_status: status,
      based_on_metrics: basedOn,
      skill_score: skillScore,
      skill_percentile: heuristicIndex,
      heuristic_skill_index: heuristicIndex,
      confidence: Number(confidence.toFixed(2)),
      classification,
      rank_baseline_premier: rankBaselinePremier,
      rank_fit_delta: rankFitDelta,
      mechanics_score: mechanics.metrics.length ? Math.round(mechanics.score) : null,
      combat_score: combat.metrics.length ? Math.round(combat.score) : null,
      game_sense_score: gameSense.metrics.length ? Math.round(gameSense.score) : null,
      utility_score: utilityComponent.metrics.length ? Math.round(utilityComponent.score) : null,
      consistency_score: consistency.metrics.length ? Math.round(consistency.score) : null,
      supporting_evidence: supportingEvidence,
      contradicting_evidence: contradictingEvidence,
      model_version: this.MODEL_VERSION,
      calculated_at: new Date().toISOString(),
    };
  }
}
