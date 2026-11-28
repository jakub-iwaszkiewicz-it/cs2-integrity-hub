// CS2 Integrity Anomaly Engine
// Conservative, evidence-based anomaly screening. It is not a cheat verdict.

import {
  CanonicalMetricId,
  UnifiedMetric,
  IntegrityReport,
  IntegrityClassification,
  EvidenceItem,
} from '@/lib/types/player';

import { banStatuses } from './ban-status';
import { analyticalMetricUsable, independentAnalysisCount } from './metric-policy';

function observedMetric(
  metrics: Record<CanonicalMetricId, UnifiedMetric>,
  id: CanonicalMetricId
): number | null {
  const metric = metrics[id];
  if (!analyticalMetricUsable(metric) || metric.confidence < 0.5 || !metric.sources.every(source => source.sample_size !== null && Number.isSafeInteger(source.sample_size) && source.sample_size >= 10)) return null;
  return metric.value;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export class IntegrityEngine {
  public static readonly MODEL_VERSION = 'cs2-integrity-heuristic-v2.1';

  public static analyzeIntegrity(
    metrics: Record<CanonicalMetricId, UnifiedMetric>,
    vacBanned: boolean | null,
    communityBanned: boolean | null,
    faceitBanned: boolean | null,
    demoRoundsAnalyzed = 0
  ): IntegrityReport {
    const aim = observedMetric(metrics, 'aim_score');
    const hs = observedMetric(metrics, 'headshot_percentage');
    const kd = observedMetric(metrics, 'kd_ratio');
    const reactionTime = observedMetric(metrics, 'reaction_time_ms');
    const crosshairPlacement = observedMetric(metrics, 'crosshair_placement');
    const counterStrafing = observedMetric(metrics, 'counter_strafing');

    const telemetrySignals = [aim, hs, kd, reactionTime, crosshairPlacement, counterStrafing]
      .filter((value): value is number => value !== null);

    const supporting: EvidenceItem[] = [];
    const contradicting: EvidenceItem[] = [];
    let anomalyScore = 0;
    let statisticalAimAnomaly = 0;

    // Official moderation / anti-cheat records are factual account signals, not proof about a specific match.
    if (vacBanned) {
      supporting.push({
        id: 'integrity-vac-record',
        title: 'Official VAC record detected',
        description: 'Steam reports a Valve Anti-Cheat ban on the account. This is an authoritative account-status signal, but it does not by itself attribute cheating to any specific match analyzed here.',
        observed_value: 'VAC record present',
        weight: 0,
        confidence: 1,
        direction: 'NEUTRAL',
      });
    }

    if (faceitBanned) {
      supporting.push({
        id: 'integrity-faceit-record',
        title: 'Active FACEIT ban record detected',
        description: 'FACEIT reports an active restriction for this account. The restriction reason should be inspected in the provider source before drawing conclusions.',
        observed_value: 'FACEIT restriction present',
        weight: 0,
        confidence: 0.98,
        direction: 'NEUTRAL',
      });
    }

    if (communityBanned) {
      supporting.push({
        id: 'integrity-community-record',
        title: 'Steam Community restriction detected',
        description: 'Steam reports an account-level Community restriction. This is not equivalent to a cheating ban and is recorded separately from telemetry scoring.',
        observed_value: 'Community restriction present',
        weight: 0,
        confidence: 0.98,
        direction: 'NEUTRAL',
      });
    }

    // Provider telemetry is treated conservatively. Different services can use different methodologies.
    if (reactionTime !== null) {
      if (reactionTime < 170) {
        anomalyScore += 20;
        statisticalAimAnomaly += 24;
        supporting.push({
          id: 'integrity-reaction-extreme',
          title: 'Unusually low provider reaction / time-to-damage value',
          description: 'The reported provider telemetry is an extreme low value. It is a statistical flag only because provider methodology, pre-aim, angle knowledge and event definitions can materially affect this metric.',
          metric: 'reaction_time_ms',
          observed_value: `${Math.round(reactionTime)} ms`,
          expected_range: 'Provider and context dependent',
          weight: 0.35,
          confidence: 0.55,
          direction: 'SUPPORTING',
        });
      } else if (reactionTime < 210) {
        anomalyScore += 8;
        statisticalAimAnomaly += 10;
        supporting.push({
          id: 'integrity-reaction-fast',
          title: 'Fast reaction / time-to-damage telemetry',
          description: 'The value is fast enough to be worth contextual review, but it is not evidence of cheating on its own.',
          metric: 'reaction_time_ms',
          observed_value: `${Math.round(reactionTime)} ms`,
          expected_range: 'Provider and context dependent',
          weight: 0.18,
          confidence: 0.45,
          direction: 'SUPPORTING',
        });
      } else {
        contradicting.push({
          id: 'integrity-reaction-plausible',
          title: 'Reaction telemetry is not an extreme outlier',
          description: 'The available provider reaction / time-to-damage value does not create a strong integrity anomaly by itself.',
          metric: 'reaction_time_ms',
          observed_value: `${Math.round(reactionTime)} ms`,
          weight: 0.2,
          confidence: 0.55,
          direction: 'CONTRADICTING',
        });
      }
    }

    if (crosshairPlacement !== null && crosshairPlacement < 1.5) {
      anomalyScore += 10;
      statisticalAimAnomaly += 14;
      supporting.push({
        id: 'integrity-crosshair-extreme',
        title: 'Extremely tight crosshair placement telemetry',
        description: 'The provider-reported pre-aim / crosshair distance is unusually low. Map knowledge, opponent distribution and provider methodology can produce legitimate extremes, so this remains a weak signal.',
        metric: 'crosshair_placement',
        observed_value: `${crosshairPlacement.toFixed(2)}°`,
        expected_range: 'Provider and sample dependent',
        weight: 0.2,
        confidence: 0.45,
        direction: 'SUPPORTING',
      });
    }

    if (aim !== null && aim >= 96) {
      // High skill alone is contextual, not anomaly evidence.
      supporting.push({
        id: 'integrity-aim-high',
        title: 'Very high mechanical aim rating',
        description: 'The provider aim score is in an extreme range. A high aim score is common among strong players and is not suspicious without additional independent evidence.',
        metric: 'aim_score',
        observed_value: `${aim.toFixed(1)}/100`,
        expected_range: 'Provider and rank dependent',
        weight: 0.15,
        confidence: 0.45,
        direction: 'SUPPORTING',
      });
    }

    if (hs !== null && kd !== null) {
      if (hs >= 80 && kd >= 1.7) {
        // High HS and K/D alone do not establish an anomaly.
        supporting.push({
          id: 'integrity-hs-kd-outlier',
          title: 'High headshot share combined with high K/D',
          description: 'The combination is a statistical outlier worth contextual review, but weapon choice, role and player skill can explain it legitimately.',
          metric: 'headshot_percentage',
          observed_value: `${hs.toFixed(1)}% HS, ${kd.toFixed(2)} K/D`,
          expected_range: 'Rank, role and weapon dependent',
          weight: 0.2,
          confidence: 0.5,
          direction: 'SUPPORTING',
        });
      } else {
        contradicting.push({
          id: 'integrity-hs-kd-plausible',
          title: 'Headshot and K/D combination is not an extreme joint outlier',
          description: 'The observed headshot share and K/D do not create a strong integrity signal in this heuristic screen.',
          observed_value: `${hs.toFixed(1)}% HS, ${kd.toFixed(2)} K/D`,
          weight: 0.2,
          confidence: 0.55,
          direction: 'CONTRADICTING',
        });
      }
    }

    if (vacBanned === false && communityBanned === false && faceitBanned === false) {
      contradicting.push({
        id: 'integrity-no-official-record',
        title: 'No restriction reported by checked official sources',
        description: 'All three checked official account-status fields explicitly reported no restriction; this is not proof of fair play.',
        observed_value: 'No integrated ban signal',
        weight: 0.35,
        confidence: 0.8,
        direction: 'CONTRADICTING',
      });
    }

    const ids: CanonicalMetricId[] = ['aim_score','headshot_percentage','kd_ratio','reaction_time_ms','crosshair_placement','counter_strafing'];
    const used = ids.filter(id => observedMetric(metrics,id) !== null).map(id => metrics[id]);
    const enoughTelemetry = telemetrySignals.length >= 3 && independentAnalysisCount(used) >= 2;
    const analysisStatus: IntegrityReport['analysis_status'] = enoughTelemetry
      ? (telemetrySignals.length >= 5 ? 'AVAILABLE' : 'PARTIAL') : 'INSUFFICIENT_DATA';

    if (analysisStatus === 'INSUFFICIENT_DATA') {
      return {
        analysis_status: analysisStatus,
        anomaly_score: null,
        classification: 'Insufficient Data',
        confidence: 0,
        vac_banned: vacBanned,
        community_banned: communityBanned,
        economy_banned: null,
        faceit_banned: faceitBanned,
        ban_statuses: banStatuses(vacBanned, communityBanned, faceitBanned),
        demo_coverage_rounds: demoRoundsAnalyzed,
        statistical_aim_anomaly: null,
        vision_anomaly: null,
        consistency_anomaly: null,
        supporting_evidence: supporting,
        contradicting_evidence: contradicting,
        suspicious_events: [],
        model_version: this.MODEL_VERSION,
      };
    }

    const finalAnomalyScore = clamp(Math.round(anomalyScore), 0, 100);
    let classification: IntegrityClassification = 'Nominal';
    if (finalAnomalyScore >= 75) classification = 'Substantial Discrepancy';
    else if (finalAnomalyScore >= 45) classification = 'Elevated Anomaly Indicator';
    else if (finalAnomalyScore >= 20) classification = 'Minor Statistical Outlier';

    // No demo means no line-of-sight / event-level vision analysis. Never manufacture suspicious events.
    const telemetryCoverage = clamp(telemetrySignals.length / 6, 0, 1);
    const confidence = clamp(used.reduce((sum,m)=>sum+m.confidence,0)/used.length * telemetryCoverage, 0, 0.68);

    return {
      analysis_status: analysisStatus,
      anomaly_score: finalAnomalyScore,
      classification,
      confidence: Number(confidence.toFixed(2)),
      vac_banned: vacBanned,
      community_banned: communityBanned,
      economy_banned: null,
      faceit_banned: faceitBanned,
        ban_statuses: banStatuses(vacBanned, communityBanned, faceitBanned),
      ban_details: vacBanned
        ? 'Steam reports a VAC ban record.'
        : faceitBanned
          ? 'FACEIT reports an active restriction.'
          : communityBanned
            ? 'Steam reports a Community restriction.'
            : undefined,
      demo_coverage_rounds: demoRoundsAnalyzed,
      statistical_aim_anomaly: reactionTime !== null || crosshairPlacement !== null ? clamp(Math.round(statisticalAimAnomaly), 0, 100) : null,
      vision_anomaly: null,
      consistency_anomaly: null, // No longitudinal consistency model is implemented.
      supporting_evidence: supporting,
      contradicting_evidence: contradicting,
      suspicious_events: [],
      model_version: this.MODEL_VERSION,
    };
  }
}
