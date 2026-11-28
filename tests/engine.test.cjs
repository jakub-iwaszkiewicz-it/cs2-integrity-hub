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
  return { metric_id:'headshot_percentage', provider:'faceit', provider_name:'Synthetic source', raw_name:'HS', raw_value:value, normalized_value:value, raw_scale:{min:0,max:100}, unit:'%', sample_size:20, match_window:'last_20', fetched_at:'2026-01-01T00:00:00Z', source_reliability:.8, methodology_compatibility:1, confidence:.8, independence_key:'source-a', aggregation_allowed:true, analysis_allowed:true, ...patch };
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

const { parseStrictNumeric, steamAccountTo64, isIndividualSteam64 } = require('../lib/engine/input-validation.ts');
const { IdentityResolver } = require('../lib/engine/identity-resolver.ts');
test('strict numeric parser rejects malformed fields', () => {
  for (const v of ['42abc', '1,2', '12%%', '0x10', '', Infinity, NaN, null]) assert.equal(parseStrictNumeric(v), null);
});
test('strict numeric parser preserves supported decimal values', () => {
  for (const [v, expected] of [['1%',1], ['1,234.5',1234.5], ['-.5',-.5], ['1e2',100], [0,0]]) assert.equal(parseStrictNumeric(v), expected);
});
test('Steam account IDs enforce unsigned 32-bit bounds', () => {
  assert.equal(steamAccountTo64(0n), null);
  assert.equal(steamAccountTo64(4294967296n), null);
  assert.equal(steamAccountTo64(4294967295n), '76561202255233023');
  assert.equal(isIndividualSteam64('76561202255233023'), true);
  assert.equal(isIndividualSteam64('76561202255233024'), false);
});
test('direct identity resolution accepts upper range and rejects invalid IDs', async () => {
  assert.equal((await IdentityResolver.resolve('76561202255233023')).canonical_steam_id, '76561202255233023');
  assert.equal((await IdentityResolver.resolve('76561202255233024')).canonical_steam_id, '');
  assert.equal((await IdentityResolver.resolve('https://steamcommunity.com/profiles/76561202255233023')).canonical_steam_id, '76561202255233023');
});
test('Steam2 and Steam3 reject overflow and malformed brackets', () => {
  assert.equal(IdentityResolver.steam2ToSteam64('STEAM_1:1:2147483648'), null);
  assert.equal(IdentityResolver.steam3ToSteam64('[U:1:4294967296]'), null);
  assert.equal(IdentityResolver.steam3ToSteam64('[U:1:1'), null);
  assert.equal(IdentityResolver.steam3ToSteam64('[U:1:1]'), '76561197960265729');
});
test('invalid percentage observations and invalid quality are excluded', () => {
  for (const value of [-1, 101]) assert.equal(metric([observation(value)]).source_count, 0);
  for (const confidence of [NaN, -1, 0, 2]) assert.equal(metric([observation(50,{confidence})]).source_count, 0);
});
test('valid observed one percent stays one percent', () => assert.equal(metric([observation(1)]).value, 1));

const { confirmedBoolean, steamBanFlags, faceitBanFlag, banStatuses } = require('../lib/engine/ban-status.ts');
test('ban status distinguishes confirmed false and unknown', () => {
  assert.equal(confirmedBoolean('false'), null);
  assert.deepEqual(banStatuses(true, false, null), {vac:'BANNED',community:'NOT_BANNED',faceit:'UNKNOWN'});
});
test('Steam ban response must contain the requested account and strict booleans', () => {
  const id = 'synthetic-account';
  assert.deepEqual(steamBanFlags(null,id), {vac:null,community:null});
  assert.deepEqual(steamBanFlags({players:[{SteamId:'other',VACBanned:true}]},id), {vac:null,community:null});
  assert.deepEqual(steamBanFlags({players:[{SteamId:id,VACBanned:false,CommunityBanned:true}]},id), {vac:false,community:true});
  assert.deepEqual(steamBanFlags({players:[{SteamId:id,VACBanned:'false'}]},id), {vac:null,community:null});
});
test('FACEIT absent or malformed ban data remains unknown', () => {
  for(const data of [null,{}, {items:[{}]}, {items:[{ends_at:'invalid'}]}]) assert.equal(faceitBanFlag(data,1000),null);
  assert.equal(faceitBanFlag({items:[]},1000),false);
  assert.equal(faceitBanFlag({items:[{ends_at:2}]},1000),true);
  assert.equal(faceitBanFlag({items:[{ends_at:1}]},2000),false);
});
test('unknown official status does not manufacture contradictory evidence', () => {
  const report = I.analyzeIntegrity(A.aggregateAll([]),null,null,null);
  assert.equal(report.ban_statuses.vac,'UNKNOWN');
  assert.equal(report.contradicting_evidence.some(x=>x.id==='integrity-no-official-record'),false);
});

const { originKey, analysisAllowed, independentAnalysisCount } = require('../lib/engine/metric-policy.ts');
test('source origin is normalized consistently',()=>{assert.equal(originKey(observation(40,{independence_key:' FACEIT '})),'faceit')});
test('case variants of a source do not inflate independence',()=>{const m=metric([observation(40,{independence_key:'FACEIT'}),observation(40,{provider:'reported',independence_key:' faceit '})]);assert.equal(m.independent_source_count,1);assert.equal(independentAnalysisCount([m]),1)});
test('display-only observations cannot enter analytical aggregation',()=>{const raw=[observation(90,{analysis_allowed:false}),observation(40,{provider:'csstats',independence_key:'csstats'})];assert.equal(A.aggregateForAnalysis(raw).headshot_percentage.value,40)});
test('protected observations and Leetify mirrors are not analytical inputs',()=>{for(const patch of [{aggregation_allowed:false},{independence_key:' Leetify '},{analysis_allowed:false}]){assert.equal(analysisAllowed(observation(90,patch)),false);assert.equal(A.aggregateForAnalysis([observation(90,patch)]).headshot_percentage.source_count,0)}});
test('conflicting metrics are not usable for analysis',()=>{const {analyticalMetricUsable}=require('../lib/engine/metric-policy.ts');assert.equal(analyticalMetricUsable(metric([observation(10),observation(90,{provider:'csstats',independence_key:'b'})])),false)});

const { SkillEngine } = require('../lib/engine/skill-engine.ts');
const { RankPredictor } = require('../lib/engine/rank-predictor.ts');
test('missing skill dimensions and estimates are null',()=>{const m=A.aggregateAll([]);const s=SkillEngine.analyzeSkill(m,null,null);assert.equal(s.heuristic_skill_index,null);assert.equal(s.utility_score,null);assert.equal(RankPredictor.predictRank(m,null,null,null).expected_premier,null)});
test('official sanctions alone do not manufacture a telemetry score',()=>{const r=I.analyzeIntegrity(A.aggregateAll([]),true,false,null);assert.equal(r.ban_statuses.vac,'BANNED');assert.equal(r.anomaly_score,null);assert.equal(r.vision_anomaly,null);assert.equal(r.analysis_status,'INSUFFICIENT_DATA')});
test('missing alternate-account score is null',()=>{assert.equal(S.analyzeSmurfProbability(A.aggregateAll([]),null,null,null,null,null,null).alternate_account_pattern_score,null)});

const { ApiError, apiFailure, identityFailure } = require('../lib/engine/api-errors.ts');
test('API error contract preserves safe messages and retryability',()=>{assert.deepEqual(apiFailure(new ApiError('INVALID_JSON')), {status:400,body:{success:false,error:'Request body must be valid JSON.',code:'INVALID_JSON',retryable:false}});assert.equal(apiFailure(new Error('secret')).body.error,'Unexpected internal error.')});
test('identity failures distinguish invalid, unresolved and upstream errors',()=>{for(const [method,status] of [['INVALID_STEAMID64',400],['FACEIT_NICKNAME_NOT_RESOLVED_HTTP_404',404],['STEAM_VANITY_NOT_RESOLVED_HTTP_200',422],['FACEIT_NICKNAME_NOT_RESOLVED_HTTP_429',429],['STEAM_API_KEY_REQUIRED_FOR_VANITY',503],['FACEIT_RESOLUTION_TIMEOUT',504]])assert.equal(apiFailure(identityFailure({resolution_method:method})).status,status)});

const {validateProviderUrl, readBoundedBody, safeProviderFetch, withDeadline, redactDiagnostics} = require('../lib/engine/providers/http-safety.ts');
test('outbound allowlist rejects lookalikes, credentials and non-HTTPS',()=>{
  for(const url of ['http://csstats.gg','https://csstats.gg.evil.example','https://127.0.0.1','https://a:b@csstats.gg','https://csstats.gg:444']) assert.throws(()=>validateProviderUrl(url));
  assert.equal(validateProviderUrl('https://csstats.gg/player/123').hostname,'csstats.gg');
});
test('response size limit checks declared and actual bytes',async()=>{
  await assert.rejects(readBoundedBody(new Response('x',{headers:{'content-length':'20'}}),5),/too large/);
  await assert.rejects(readBoundedBody(new Response('123456'),5),/too large/);
  assert.equal(new TextDecoder().decode(await readBoundedBody(new Response('12345'),5)),'12345');
});
test('outbound requests never follow redirects',async()=>{
  const original=global.fetch; let calls=0;
  try {global.fetch=async(_url,options)=>{calls++; assert.equal(options.redirect,'manual');return new Response(null,{status:302,headers:{location:'http://127.0.0.1'}})};
    await assert.rejects(safeProviderFetch('https://csstats.gg'),/redirect blocked/);assert.equal(calls,1);
  } finally {global.fetch=original}
});
test('bounded fetch preserves JSON responses',async()=>{
  const original=global.fetch;try {global.fetch=async()=>new Response('{"ok":true}',{headers:{'content-type':'application/json'}});assert.deepEqual(await (await safeProviderFetch('https://api.steampowered.com')).json(),{ok:true});} finally {global.fetch=original}
});
test('deadline rejects even a noncooperative provider',async()=>{await assert.rejects(withDeadline(()=>new Promise(()=>{}),5),{name:'AbortError'})});
test('aborted parent prevents request',async()=>{const c=new AbortController();c.abort();let called=false;await assert.rejects(withDeadline(async()=>{called=true},50,c.signal),{name:'AbortError'});assert.equal(called,false)});
test('diagnostic secrets are redacted',()=>{assert.deepEqual(redactDiagnostics({api_key:'abc',nested:{authorization:'Bearer x'},url:'https://csrep.gg?token=abc&x=1',count:0}),{api_key:'[REDACTED]',nested:{authorization:'[REDACTED]'},url:'https://csrep.gg?token=[REDACTED]&x=1',count:0})});

test('bounded response body uses an ArrayBuffer and handles no-content status',async()=>{const bytes=await readBoundedBody(new Response('abc'));assert.equal(bytes.buffer instanceof ArrayBuffer,true);const original=global.fetch;try{global.fetch=async()=>new Response(null,{status:204});const response=await safeProviderFetch('https://csstats.gg');assert.equal(response.status,204);assert.equal(await response.text(),'')}finally{global.fetch=original}});

test('unknown local usage permission cannot authorize derived analysis',()=>{
  for(const patch of [{aggregation_allowed:undefined},{analysis_allowed:undefined}]) assert.equal(A.aggregateForAnalysis([observation(40,patch)]).headshot_percentage.source_count,0);
  const m=metric([observation(40,{aggregation_allowed:undefined})]);
  assert.equal(m.aggregation_source_count,0); assert.equal(m.value,40);
});
test('invalid sample sizes are excluded before aggregation',()=>{
  for(const sample_size of [-100,1.5,Infinity,NaN]) assert.equal(metric([observation(40,{sample_size})]).source_count,0);
});
test('integrity cannot use a mixed known and unknown sample metric',()=>{
  const m=A.aggregateForAnalysis([
    observation(50), observation(50,{provider:'csstats',independence_key:'source-b',sample_size:null}),
    observation(1.2,{metric_id:'kd_ratio',unit:'ratio',raw_scale:{min:0,max:4}}),
    observation(80,{metric_id:'aim_score',unit:'score (0-100)',provider:'csstats',independence_key:'source-b'})
  ]);
  assert.equal(I.analyzeIntegrity(m,null,null,null).analysis_status,'INSUFFICIENT_DATA');
});

const { detectInputType } = require('../lib/engine/input-format.ts');
const { LiveDataSource } = require('../lib/data-source/live-source.ts');
test('shared syntax detection retains resolver compatibility',()=>{
  for(const input of ['synthetic-nickname','STEAM_1:0:1','[U:1:1]','https://steamcommunity.com/id/synthetic','https://faceit.com/en/players/synthetic','not a valid lookup']) assert.deepEqual(detectInputType(input),IdentityResolver.detectInputType(input));
});
test('live data source preserves request method and error contract',async()=>{
  let request;
  const source=new LiveDataSource(async(url,init)=>{request={url,init};return new Response(JSON.stringify({success:false,error:'Disabled',code:'LIVE_DISABLED',retryable:false}),{status:503})});
  await assert.rejects(source.getProfile('synthetic',{refresh:true}),{name:'ProfileRequestError',code:'LIVE_DISABLED',retryable:false});
  assert.equal(request.url,'/api/v1/players/synthetic/refresh');assert.equal(request.init.method,'POST');
});
test('live data source rejects sandbox identifiers without network access',async()=>{
  const source=new LiveDataSource(async()=>{assert.fail('Network must not be called')});
  await assert.rejects(source.getProfile('sandbox:atlas'),{code:'INVALID_INPUT'});
});
test('live data source rejects a synthetic response',async()=>{
  const source=new LiveDataSource(async()=>new Response(JSON.stringify({success:true,profile:{steam_id:'sandbox:atlas',nickname:'Atlas',is_demo_mode:true}})));
  await assert.rejects(source.getProfile('synthetic'),{code:'INVALID_RESPONSE'});
});
