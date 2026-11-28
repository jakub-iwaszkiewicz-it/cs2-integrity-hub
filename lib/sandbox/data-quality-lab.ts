import { StatisticsAggregator, aggregationWeight } from '../engine/aggregator';
import { analysisAllowed, analyticalMetricUsable, originKey } from '../engine/metric-policy';
import type { RawMetricValue, UnifiedMetric } from '../types/player';
import { SANDBOX_TIMESTAMP } from './scenarios';

export interface LabSource {
  value: number;
  confidence: number;
  reliability: number;
  compatibility: number;
  sampleSize: number | null;
  aggregationAllowed: boolean;
  analysisAllowed: boolean;
  enabled: boolean;
}
export interface LabInput { a: LabSource; b: LabSource; duplicate: boolean }
export function defaultLabInput(): LabInput {
  const base = {confidence:0.85,reliability:0.9,compatibility:1,sampleSize:20,aggregationAllowed:true,analysisAllowed:true,enabled:true};
  return {a:{...base,value:55},b:{...base,value:65},duplicate:false};
}
function makeRaw(s: LabSource, provider: 'sandbox-a' | 'sandbox-b', duplicate: boolean): RawMetricValue {
  const origin = duplicate ? 'sandbox-a' : provider;
  return {metric_id:'headshot_percentage',provider,provider_name:provider==='sandbox-a'?'Synthetic A':'Synthetic B',
    raw_name:'Headshot percentage',raw_value:s.value,normalized_value:s.value,raw_scale:{min:0,max:100},unit:'%',
    sample_size:s.sampleSize,match_window:'unknown',fetched_at:SANDBOX_TIMESTAMP,
    source_reliability:s.reliability,methodology_compatibility:s.compatibility,confidence:s.confidence,
    aggregation_allowed:s.aggregationAllowed,analysis_allowed:s.analysisAllowed,independence_key:origin,source_origin:origin};
}
function diagnostics(raw: RawMetricValue[], metric: UnifiedMetric, analytical: boolean) {
  const eligible = metric.sources.filter(s=>s.aggregation_allowed===true);
  const winners = new Map<string,RawMetricValue>();
  for(const s of eligible) {
    const key=originKey(s), current=winners.get(key);
    const score=(x:RawMetricValue)=>x.source_reliability*x.confidence*x.methodology_compatibility;
    if(!current || score(s)>score(current)) winners.set(key,s);
  }
  return raw.map(s=>{
    const accepted=metric.sources.find(x=>x.provider===s.provider);
    const winner=accepted && winners.get(originKey(accepted))===accepted;
    const weighted=metric.aggregation_method==='weighted_mean' && winner;
    return {provider:s.provider,origin:originKey(s),
      status: !accepted ? (analytical && !analysisAllowed(s)?'Excluded by analysis policy':'Rejected by validation')
        : !s.aggregation_allowed?'Display only: aggregation denied'
        : !winner?'Duplicate origin: not counted twice'
        : weighted?'Used in weighted mean':'Eligible observation; no weighted mean',
      weight: weighted && accepted ? aggregationWeight(accepted) : null};
  });
}
export function evaluateLab(input: LabInput) {
  const raw:RawMetricValue[]=[];
  if(input.a.enabled) raw.push(makeRaw(input.a,'sandbox-a',false));
  if(input.b.enabled) raw.push(makeRaw(input.b,'sandbox-b',input.duplicate));
  const display=StatisticsAggregator.aggregateAll(raw).headshot_percentage;
  const analysis=StatisticsAggregator.aggregateForAnalysis(raw).headshot_percentage;
  return {raw,display,analysis,analyticalUsable:analyticalMetricUsable(analysis),
    displayDiagnostics:diagnostics(raw,display,false),analysisDiagnostics:diagnostics(raw,analysis,true)};
}
