import { buildSyntheticMatches, buildSyntheticSnapshots } from './history';
import { StatisticsAggregator } from '../engine/aggregator';
import { SkillEngine } from '../engine/skill-engine';
import { RankPredictor } from '../engine/rank-predictor';
import { SmurfDetector } from '../engine/smurf-detector';
import { IntegrityEngine } from '../engine/integrity-engine';
import { banStatuses } from '../engine/ban-status';
import { buildSyntheticObservations, SYNTHETIC_SOURCE_NAMES } from './fixtures';
import type { SandboxProvider } from './fixtures';
import { SANDBOX_TIMESTAMP } from './scenarios';
import type { Scenario } from './scenarios';
import type { UnifiedPlayerProfile, ProviderHealth, SourceLineageSummary, EvidenceItem } from '../types/player';

function labelEvidence(item: EvidenceItem): EvidenceItem {
  return {...item, title: 'Synthetic: ' + item.title,
    description: item.id.startsWith('integrity-') && item.id.endsWith('-record')
      ? 'Simulated account-status record in a fictional scenario; no external service was queried.'
      : 'Fictional input: ' + item.description.replace('A real provider reported', 'A synthetic source supplied')};
}

function analyzeScenario(scenario: Scenario) {
  const raw = buildSyntheticObservations(scenario);
  const display = StatisticsAggregator.aggregateAll(raw);
  const analysis = StatisticsAggregator.aggregateForAnalysis(raw);
  const skill = SkillEngine.analyzeSkill(analysis, scenario.premier, scenario.elo);
  skill.calculated_at = SANDBOX_TIMESTAMP;
  const rank = RankPredictor.predictRank(analysis, scenario.premier, scenario.elo, scenario.level);
  const smurf = SmurfDetector.analyzeSmurfProbability(analysis, scenario.age, scenario.hours, scenario.matches, scenario.premier, rank.expected_premier, skill.heuristic_skill_index);
  const [vac, community, faceit] = scenario.bans;
  const integrity = IntegrityEngine.analyzeIntegrity(analysis, vac, community, faceit, 0);
  return {raw,display,skill,rank,smurf,integrity};
}

export function buildSandboxProfile(scenario: Scenario): UnifiedPlayerProfile {
  const {raw,display,skill,rank,smurf,integrity} = analyzeScenario(scenario);
  const [vac, community, faceit] = scenario.bans;
  for (const report of [skill, rank, smurf, integrity]) {
    report.supporting_evidence = report.supporting_evidence.map(labelEvidence);
    report.contradicting_evidence = report.contradicting_evidence.map(labelEvidence);
  }
  const ids = [...new Set(raw.map(item => item.provider))] as SandboxProvider[];
  const statuses: ProviderHealth[] = ids.map(id => {
    const observations = raw.filter(item => item.provider === id);
    return {
      id, name: SYNTHETIC_SOURCE_NAMES[id], status: 'AVAILABLE',
      transport_status: 'NOT_TESTED', player_data_status: scenario.variant === 'sparse' ? 'PARTIAL_DATA' : 'DATA_AVAILABLE',
      integration_type: 'LINK_OUT', source_role: id === 'sandbox-relay' ? 'RELAY' : 'DIRECT',
      requires_auth: false, is_configured: false, latency_ms: 0,
      last_fetched_at: null, last_error: null, reliability_score: observations[0].source_reliability,
      description: 'Local fictional fixture; no network transport or real provider.',
      endpoint_url: '', raw_field_count: observations.length, canonical_metric_count: observations.length,
    };
  });
  const lineage: SourceLineageSummary[] = ids.map(id => {
    const observations = raw.filter(item=>item.provider===id);
    return {provider:id, source_role:id==='sandbox-relay'?'RELAY':'DIRECT',
      origin_keys:[...new Set(observations.map(item=>item.independence_key ?? id))],
      observed_metric_count:observations.length, aggregation_eligible_count:observations.filter(item=>item.aggregation_allowed===true).length,
      note:'Synthetic observations; relay shares origin with A.'};
  });
  const metrics = Object.values(display);
  const observed = metrics.filter(m=>m.source_count>0 && m.display_value!=='N/A');
  for (const metric of metrics) {
    if (!metric.source_count) metric.calculation_formula = 'No synthetic observation is available for this metric.';
  }
  return {
    steam_id: scenario.id, canonical_id: scenario.id, nickname: scenario.nickname,
    avatar_url:'', profile_url:'', country_code:null, account_created_at:null,
    account_age_years:scenario.age, steam_level:null, cs2_hours:scenario.hours,
    total_cs2_matches:scenario.matches, premier_rating:scenario.premier,
    premier_rank_tier:scenario.premier===null?'N/A':'Synthetic ranking',
    faceit_id:null, faceit_nickname:null, faceit_level:scenario.level, faceit_elo:scenario.elo,
    vac_banned:vac, community_banned:community, faceit_banned:faceit,
    ban_statuses:banStatuses(vac,community,faceit), available_sources_count:ids.length,
    total_queried_sources_count:0, observed_metric_count:observed.length,
    supported_metric_count:metrics.length, data_coverage_percentage:Math.round(observed.length/metrics.length*100),
    overall_data_confidence:observed.length?Number((observed.reduce((sum,m)=>sum+m.confidence,0)/metrics.length).toFixed(2)):0,
    fetched_at:SANDBOX_TIMESTAMP, is_demo_mode:true, unified_metrics:display,
    skill_report:skill, rank_prediction:rank, smurf_report:smurf, integrity_report:integrity,
    matches:buildSyntheticMatches(scenario), history_snapshots:buildSyntheticSnapshots(scenario, past => {
      const result = analyzeScenario(past);
      const metric = (id: 'aim_score' | 'adr' | 'kd_ratio' | 'kast_percentage') => result.display[id].source_count > 0 ? result.display[id].value : null;
      return {premier_rating:past.premier, faceit_elo:past.elo,
        skill_score:result.skill.heuristic_skill_index, aim_score:metric('aim_score'), adr:metric('adr'),
        kd_ratio:metric('kd_ratio'), kast:metric('kast_percentage'),
        smurf_probability:result.smurf.alternate_account_pattern_score,
        integrity_anomaly:result.integrity.anomaly_score, expected_premier:result.rank.expected_premier};
    }), provider_statuses:statuses, external_signals:[], source_lineage:lineage,
  };
}
