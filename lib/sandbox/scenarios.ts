import type { CanonicalMetricId } from '../types/player';

export const SANDBOX_TIMESTAMP = '2026-01-01T00:00:00.000Z';
export type ScenarioId = 'sandbox:atlas' | 'sandbox:vector' | 'sandbox:nova' | 'sandbox:echo' | 'sandbox:orbit' | 'sandbox:cipher';
export type SyntheticValues = Partial<Record<CanonicalMetricId, number>>;
export interface Scenario {
  readonly id: ScenarioId;
  readonly nickname: string;
  readonly description: string;
  readonly values: SyntheticValues;
  readonly premier: number | null;
  readonly elo: number | null;
  readonly level: number | null;
  readonly age: number | null;
  readonly hours: number | null;
  readonly matches: number | null;
  readonly sample: number;
  readonly variant: 'balanced' | 'advanced' | 'sparse' | 'conflict' | 'mismatch' | 'anomaly';
  readonly bans: readonly [boolean | null, boolean | null, boolean | null];
}
const baseline: SyntheticValues = {
  aim_score: 72, adr: 82, kd_ratio: 1.15, kast_percentage: 73,
  positioning_score: 69, utility_score: 65, headshot_percentage: 48,
  reaction_time_ms: 265, crosshair_placement: 8, counter_strafing: 82,
  accuracy_percentage: 32, win_rate: 53, rating: 1.12,
  utility_damage_per_round: 18, enemies_flashed_per_round: 1.3,
};
const scenarios: readonly Scenario[] = [
  {id:'sandbox:atlas',nickname:'ATLAS',description:'Balanced fictional telemetry with independent observations.',values:{...baseline},premier:14000,elo:1350,level:6,age:4,hours:1200,matches:280,sample:20,variant:'balanced',bans:[false,false,false]},
  {id:'sandbox:vector',nickname:'VECTOR',description:'Strong fictional mechanics without a misconduct verdict.',values:{...baseline,aim_score:97,adr:110,kd_ratio:1.7,headshot_percentage:82,counter_strafing:94,kast_percentage:81,positioning_score:85,rating:1.5},premier:24000,elo:2300,level:10,age:7,hours:4000,matches:900,sample:20,variant:'advanced',bans:[false,false,false]},
  {id:'sandbox:nova',nickname:'NOVA',description:'Sparse fictional data; unknown is not zero.',values:{adr:65,utility_damage_per_round:0},premier:null,elo:null,level:null,age:null,hours:null,matches:null,sample:5,variant:'sparse',bans:[null,null,null]},
  {id:'sandbox:echo',nickname:'ECHO',description:'Conflicting independent observations and a duplicate relay.',values:{...baseline,headshot_percentage:25},premier:13000,elo:1200,level:5,age:3,hours:800,matches:180,sample:20,variant:'conflict',bans:[null,false,null]},
  {id:'sandbox:orbit',nickname:'ORBIT',description:'Fictional rank mismatch; alternative explanations remain possible.',values:{...baseline,aim_score:91,adr:108,kd_ratio:1.6,kast_percentage:80,positioning_score:85,rating:1.4},premier:5000,elo:800,level:3,age:0.5,hours:120,matches:35,sample:20,variant:'mismatch',bans:[false,false,null]},
  {id:'sandbox:cipher',nickname:'CIPHER',description:'Fictional statistical outliers and a simulated account restriction.',values:{...baseline,reaction_time_ms:145,crosshair_placement:1,aim_score:98,kd_ratio:1.8,headshot_percentage:85},premier:16000,elo:1550,level:8,age:2,hours:600,matches:120,sample:20,variant:'anomaly',bans:[true,null,false]},
];
export function listScenarios(): Scenario[] {
  return scenarios.map(s=>({...s,values:{...s.values},bans:[...s.bans]}));
}
export function getScenario(id: string): Scenario | undefined {
  return listScenarios().find(s=>s.id===id);
}
