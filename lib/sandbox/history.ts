import type { MatchSummary, PlayerSnapshot } from '../types/player';
import { SANDBOX_TIMESTAMP } from './scenarios';
import type { Scenario, ScenarioId } from './scenarios';

const DAY = 86400000;
const MAPS = ['Mirage', 'Inferno', 'Nuke', 'Ancient', 'Anubis', 'Dust II', 'Train'] as const;
const MATCH_COUNTS: Readonly<Record<ScenarioId, number>> = {
  'sandbox:atlas': 10, 'sandbox:vector': 12, 'sandbox:nova': 0,
  'sandbox:echo': 8, 'sandbox:orbit': 6, 'sandbox:cipher': 10,
};
const roundTo = (n: number, digits: number) => Number(n.toFixed(digits));
const dateBefore = (days: number) => new Date(Date.parse(SANDBOX_TIMESTAMP) - days * DAY).toISOString();

export function buildSyntheticMatches(scenario: Scenario): MatchSummary[] {
  const count = Math.min(MATCH_COUNTS[scenario.id], scenario.matches ?? 0);
  // These illustrative rows are a separate fixture, not the raw aggregate sample.
  return Array.from({length: count}, (_, i): MatchSummary => {
    const result = i % 5 === 4 ? 'TIE' : i % 3 === 1 ? 'LOSS' : 'WIN';
    const opponent = 8 + i % 4;
    const score = result === 'TIE' ? '12:12' : result === 'WIN' ? '13:' + opponent : opponent + ':13';
    const rounds = result === 'TIE' ? 24 : 13 + opponent;
    const deaths = 12 + i % 5;
    const kd = scenario.values.kd_ratio;
    const kills = kd === undefined ? null : Math.max(0, Math.round(deaths * kd + (i % 3 - 1) * 2));
    const hs = scenario.variant === 'conflict' ? undefined : scenario.values.headshot_percentage;
    const adr = scenario.values.adr;
    const kast = scenario.values.kast_percentage;
    return {
      match_id: scenario.id + ':match:' + (i + 1), source: 'sandbox-a',
      map: MAPS[i % MAPS.length], mode: 'premier', played_at: dateBefore(i + 1),
      result, score, kills, deaths: kills === null ? null : deaths,
      assists: kills === null ? null : 3 + i % 5,
      kd_ratio: kills === null ? null : roundTo(kills / deaths, 2),
      adr: adr === undefined ? null : roundTo(Math.round(rounds * Math.max(0, adr + (i % 5 - 2) * 4)) / rounds, 1),
      kast: kast === undefined ? null : roundTo(Math.round(rounds * kast / 100) / rounds * 100, 1),
      hs_percentage: hs === undefined || kills === null || kills === 0 ? null : roundTo(Math.round(kills * hs / 100) / kills * 100, 1),
      rating: null, skill_score: null, integrity_anomaly_score: null,
    };
  });
}

type SnapshotValues = Omit<PlayerSnapshot, 'snapshot_id' | 'captured_at'>;
export function buildSyntheticSnapshots(scenario: Scenario, summarize: (s: Scenario) => SnapshotValues): PlayerSnapshot[] {
  const count = scenario.variant === 'sparse' ? 1 : 3;
  return Array.from({length: count}, (_, i) => {
    const values = {...scenario.values};
    if (i > 0) {
      if (values.adr !== undefined) values.adr = Math.max(0, values.adr - i * 3);
      if (values.kd_ratio !== undefined) values.kd_ratio = roundTo(Math.max(0, values.kd_ratio - i * 0.05), 2);
      if (values.aim_score !== undefined) values.aim_score = Math.max(0, values.aim_score - i * 2);
      if (values.kast_percentage !== undefined) values.kast_percentage = Math.max(0, values.kast_percentage - i);
    }
    const past: Scenario = {...scenario, values,
      premier: scenario.premier === null ? null : Math.max(0, scenario.premier - i * 200),
      age: scenario.age === null ? null : Math.max(0, scenario.age - i * 7 / 365.25),
      hours: scenario.hours === null ? null : Math.max(0, scenario.hours - i * 5),
      matches: scenario.matches === null ? null : Math.max(0, scenario.matches - i * 2),
    };
    return {snapshot_id: scenario.id + ':snapshot:' + (i + 1), captured_at: dateBefore(i * 7), ...summarize(past)};
  });
}
