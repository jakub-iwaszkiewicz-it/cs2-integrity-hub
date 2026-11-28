const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
// Compile the TypeScript modules in memory; no network requests or live accounts.
require.extensions['.ts'] = function (module, filename) {
  const source = fs.readFileSync(filename, 'utf8');
  const result = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(result.outputText, filename);
};
const { StatisticsAggregator: A } = require('../lib/engine/aggregator.ts');
const { IntegrityEngine: I } = require('../lib/engine/integrity-engine.ts');
const { SmurfDetector: S } = require('../lib/engine/smurf-detector.ts');
const { DemoParserService: D } = require('../lib/engine/demo-parser.ts');
const { validLookup, liveQueriesEnabled } = require('../lib/engine/query-policy.ts');
function observation(value, patch = {}) {
  return { metric_id:'headshot_percentage', provider:'faceit', provider_name:'Synthetic source', raw_name:'HS', raw_value:value, normalized_value:value, raw_scale:{min:0,max:100}, unit:'%', sample_size:20, match_window:'last_20', fetched_at:'2026-01-01T00:00:00Z', source_reliability:.8, methodology_compatibility:1, confidence:.8, independence_key:'source-a', ...patch };
}
const metric = xs => A.aggregateAll(xs).headshot_percentage;
test('missing metric remains N/A, not observed zero',()=>{const m=metric([]);assert.equal(m.display_value,'N/A');assert.equal(m.source_count,0);assert.equal(m.confidence,0)});
test('actual zero remains observed',()=>{const m=metric([observation(0)]);assert.equal(m.value,0);assert.equal(m.source_count,1);assert.notEqual(m.display_value,'N/A')});
test('nonfinite input discarded',()=>assert.equal(metric([observation(Infinity)]).source_count,0));
test('incompatible methodology discarded',()=>assert.equal(metric([observation(20,{methodology_compatibility:.3})]).source_count,0));
test('fraction normalized to percentage',()=>assert.equal(metric([observation(.42,{raw_scale:{min:0,max:1}})]).value,42));
test('same provider and origin keeps strongest observation',()=>{const m=metric([observation(20,{confidence:.1}),observation(40,{confidence:.9})]);assert.equal(m.source_count,1);assert.equal(m.value,40)});
test('relay does not create independent evidence',()=>{const m=metric([observation(40),observation(50,{provider:'reported',confidence:.4})]);assert.equal(m.source_count,2);assert.equal(m.independent_source_count,1);assert.equal(m.aggregation_source_count,1);assert.equal(m.value,40)});
test('distinct origins aggregate',()=>{const m=metric([observation(40),observation(50,{provider:'csstats',independence_key:'source-b'})]);assert.equal(m.independent_source_count,2);assert.equal(m.value,45)});
test('protected observations not averaged',()=>{const m=metric([observation(40,{aggregation_allowed:false}),observation(80,{provider:'csstats',independence_key:'source-b',aggregation_allowed:false})]);assert.equal(m.aggregation_source_count,0);assert.equal(m.aggregation_method,'single_source')});
test('conflicting observations flagged',()=>assert.equal(metric([observation(10),observation(90,{provider:'csstats',independence_key:'source-b'})]).has_conflict,true));
test('empty evidence cannot generate integrity verdict',()=>{const r=I.analyzeIntegrity(A.aggregateAll([]),false,false,false);assert.equal(r.analysis_status,'INSUFFICIENT_DATA');assert.equal(r.confidence,0);assert.equal(r.suspicious_events.length,0)});
test('missing context cannot generate smurf pattern score',()=>{const r=S.analyzeSmurfProbability(A.aggregateAll([]),null,null,null,null,null,null);assert.equal(r.analysis_status,'INSUFFICIENT_DATA');assert.equal(r.confidence,0)});
test('demo analysis is explicitly unavailable',()=>assert.equal(D.IMPLEMENTATION_STATUS,'REQUIRES_LOCAL_WORKER'));
test('lookup validation rejects bad input',()=>{for(const v of ['',null,{},'a'.repeat(257),'a\n'])assert.equal(validLookup(v),false);assert.equal(validLookup('sample-query'),true)});
test('provider opt-in requires exact true',()=>{const old=process.env.LIVE_PROVIDER_QUERIES;try{delete process.env.LIVE_PROVIDER_QUERIES;assert.equal(liveQueriesEnabled(),false);process.env.LIVE_PROVIDER_QUERIES='1';assert.equal(liveQueriesEnabled(),false);process.env.LIVE_PROVIDER_QUERIES='true';assert.equal(liveQueriesEnabled(),true)}finally{if(old===undefined)delete process.env.LIVE_PROVIDER_QUERIES;else process.env.LIVE_PROVIDER_QUERIES=old}});
