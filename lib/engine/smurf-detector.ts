// Explainable smurf-pattern heuristic.
// It estimates mismatch signals; it does not infer player intent as fact.

import { CanonicalMetricId, UnifiedMetric, SmurfReport, SmurfClassification, SmurfHypothesis, EvidenceItem } from '@/lib/types/player';

import { analyticalMetricUsable } from './metric-policy';

function observed(metrics: Record<CanonicalMetricId, UnifiedMetric>, id: CanonicalMetricId): UnifiedMetric | null {
  const metric = metrics[id];
  return analyticalMetricUsable(metric) ? metric : null;
}

export class SmurfDetector {
  public static readonly MODEL_VERSION = 'cs2-smurf-heuristic-v2.1';

  public static analyzeSmurfProbability(
    metrics: Record<CanonicalMetricId, UnifiedMetric>,
    accountAgeYears: number | null,
    cs2Hours: number | null,
    totalMatches: number | null,
    currentPremier: number | null,
    expectedPremier: number | null,
    skillIndex: number | null
  ): SmurfReport {
    const valid = (v: number | null) => v !== null && Number.isFinite(v) && v >= 0 ? v : null;
    accountAgeYears = valid(accountAgeYears); cs2Hours = valid(cs2Hours); totalMatches = valid(totalMatches);
    currentPremier = valid(currentPremier); expectedPremier = valid(expectedPremier); skillIndex = valid(skillIndex);
    if (currentPremier === 0) currentPremier = null;
    const aim = observed(metrics, 'aim_score');
    const kd = observed(metrics, 'kd_ratio');
    const adr = observed(metrics, 'adr');
    const contextSignals = [accountAgeYears, cs2Hours, totalMatches, currentPremier].filter((value) => value !== null).length;

    if (expectedPremier === null || expectedPremier <= 0 || skillIndex === null || skillIndex <= 0 || contextSignals < 2 || (!aim && !kd && !adr)) {
      return {
        analysis_status: 'INSUFFICIENT_DATA',
        smurf_probability: 0,
        alternate_account_pattern_score: null,
        classification: 'Insufficient Data',
        hypothesis: 'INSUFFICIENT DATA',
        confidence: 0,
        account_age_years: accountAgeYears,
        cs2_hours: cs2Hours,
        total_matches: totalMatches,
        rapid_progression_detected: false,
        mechanics_rank_mismatch: false,
        supporting_evidence: [],
        contradicting_evidence: [],
        model_version: this.MODEL_VERSION,
      };
    }

    let score = 10;
    const supporting: EvidenceItem[] = [];
    const contradicting: EvidenceItem[] = [];
    const rankDelta = currentPremier !== null ? expectedPremier - currentPremier : 0;

    if (currentPremier !== null && rankDelta > 6500) {
      score += 28;
      supporting.push({ id: 'smurf-rank-large', title: 'Large rank mismatch', description: 'Observed performance is materially above the current Premier rating according to the low-confidence rank heuristic.', observed_value: currentPremier, expected_range: String(expectedPremier), deviation: `+${rankDelta}`, weight: 0.8, confidence: 0.58, direction: 'SUPPORTING' });
    } else if (currentPremier !== null && rankDelta > 3000) {
      score += 15;
      supporting.push({ id: 'smurf-rank-medium', title: 'Moderate rank mismatch', description: 'Current rank is below the level suggested by the observed statistics.', observed_value: currentPremier, expected_range: String(expectedPremier), deviation: `+${rankDelta}`, weight: 0.65, confidence: 0.55, direction: 'SUPPORTING' });
    }

    if (accountAgeYears !== null) {
      if (accountAgeYears < 1 && skillIndex >= 85) {
        score += 22;
        supporting.push({ id: 'smurf-young-skilled', title: 'Young Steam account with high observed skill', description: 'A young account combined with strong gameplay metrics is consistent with prior experience on another account, but it is not proof of intentional smurfing.', observed_value: `${accountAgeYears.toFixed(1)} years`, weight: 0.75, confidence: 0.72, direction: 'SUPPORTING' });
      } else if (accountAgeYears >= 5) {
        score -= 12;
        contradicting.push({ id: 'smurf-mature-account', title: 'Established Steam account', description: 'A mature account is less consistent with a newly-created disposable alternate account.', observed_value: `${accountAgeYears.toFixed(1)} years`, weight: 0.7, confidence: 0.82, direction: 'CONTRADICTING' });
      }
    }

    if (cs2Hours !== null) {
      const strongMechanics = (aim?.value ?? 0) >= 82 || (kd?.value ?? 0) >= 1.35 || (adr?.value ?? 0) >= 95;
      if (cs2Hours < 300 && strongMechanics) {
        score += 22;
        supporting.push({ id: 'smurf-hours-mechanics', title: 'Strong mechanics with low visible playtime', description: 'Visible app playtime is low relative to observed gameplay output. Prior FPS experience, hidden playtime or an alternate account are all possible explanations.', observed_value: `${cs2Hours.toFixed(0)} hours`, weight: 0.72, confidence: 0.68, direction: 'SUPPORTING' });
      } else if (cs2Hours > 1500) {
        score -= 18;
        contradicting.push({ id: 'smurf-hours-veteran', title: 'High visible CS playtime', description: 'Extensive playtime provides a straightforward explanation for advanced mechanics.', observed_value: `${cs2Hours.toFixed(0)} hours`, weight: 0.8, confidence: 0.82, direction: 'CONTRADICTING' });
      }
    }

    if (totalMatches !== null) {
      if (totalMatches < 50 && skillIndex >= 85) {
        score += 13;
        supporting.push({ id: 'smurf-low-match-sample', title: 'High output in a small tracked match sample', description: 'The tracked match history is short relative to the observed skill estimate.', observed_value: totalMatches, weight: 0.55, confidence: 0.6, direction: 'SUPPORTING' });
      } else if (totalMatches > 350) {
        score -= 10;
        contradicting.push({ id: 'smurf-large-history', title: 'Large tracked match history', description: 'A large tracked sample is more consistent with a settled account than a fresh alternate.', observed_value: totalMatches, weight: 0.6, confidence: 0.68, direction: 'CONTRADICTING' });
      }
    }

    const patternScore = Math.max(0, Math.min(100, Math.round(score)));
    let classification: SmurfClassification = 'Low Evidence';
    if (patternScore >= 70) classification = 'High Pattern Score';
    else if (patternScore >= 45) classification = 'Elevated Pattern Score';
    else if (patternScore >= 25) classification = 'Moderate Pattern Score';

    let hypothesis: SmurfHypothesis = 'NO CLEAR PATTERN';
    if (patternScore < 25) hypothesis = 'NO CLEAR PATTERN';
    else if (accountAgeYears !== null && accountAgeYears < 1.5 && skillIndex >= 85) hypothesis = 'NEW ACCOUNT WITH PRIOR EXPERIENCE';
    else if (accountAgeYears !== null && accountAgeYears >= 4 && cs2Hours !== null && cs2Hours < 500) hypothesis = 'RETURNING PLAYER';
    else if (patternScore >= 70 && currentPremier !== null && rankDelta > 6500 && accountAgeYears !== null && accountAgeYears < 2) hypothesis = 'ALTERNATE ACCOUNT PATTERN';
    else if (currentPremier !== null && rankDelta > 3000) hypothesis = 'RANK MISMATCH';

    const knownSignals = [accountAgeYears, cs2Hours, totalMatches, currentPremier].filter((value) => value !== null).length;
    const confidence = Math.min(0.72, 0.28 + knownSignals * 0.08 + Math.min(0.16, (aim ? 0.05 : 0) + (kd ? 0.05 : 0) + (adr ? 0.05 : 0)));

    return {
      analysis_status: knownSignals >= 4 ? 'AVAILABLE' : 'PARTIAL',
      smurf_probability: patternScore,
      alternate_account_pattern_score: patternScore,
      classification,
      hypothesis,
      confidence: Number(confidence.toFixed(2)),
      account_age_years: accountAgeYears,
      cs2_hours: cs2Hours,
      total_matches: totalMatches,
      rapid_progression_detected: false,
      mechanics_rank_mismatch: currentPremier !== null && rankDelta > 3000,
      supporting_evidence: supporting,
      contradicting_evidence: contradicting,
      model_version: this.MODEL_VERSION,
    };
  }
}
