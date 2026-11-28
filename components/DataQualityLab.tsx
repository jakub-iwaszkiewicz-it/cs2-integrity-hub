'use client';

import { useState } from 'react';
import { defaultLabInput, evaluateLab } from '@/lib/sandbox/data-quality-lab';
import type { LabSource } from '@/lib/sandbox/data-quality-lab';
import type { UnifiedMetric } from '@/lib/types/player';

function SourceControls({name,source,onChange}:{name:string;source:LabSource;onChange:(source:LabSource)=>void}) {
  const controls = [
    {key:'value',label:'Headshot percentage',min:0,max:100,step:1},
    {key:'confidence',label:'Observation confidence',min:0,max:1,step:0.05},
    {key:'reliability',label:'Source reliability',min:0,max:1,step:0.05},
    {key:'compatibility',label:'Methodology compatibility',min:0,max:1,step:0.05},
  ] as const;
  return <fieldset className="rounded-xl border border-neutral-700 p-4 space-y-3 min-w-0">
    <legend className="px-2 font-semibold">{name}</legend>
    <label className="flex gap-2 items-center"><input type="checkbox" checked={source.enabled} onChange={e=>onChange({...source,enabled:e.target.checked})}/>Include observation</label>
    {controls.map(c=><label key={c.key} className="block text-sm">
      <span className="flex justify-between gap-2">{c.label}<output>{source[c.key]}</output></span>
      <input className="w-full accent-sky-400" type="range" min={c.min} max={c.max} step={c.step} value={source[c.key]} disabled={!source.enabled} onChange={e=>onChange({...source,[c.key]:Number(e.target.value)})}/>
    </label>)}
    <label className="block text-sm">Sample size: {source.sampleSize ?? 'Unknown'}
      <input className="block w-full accent-sky-400" type="range" min={0} max={50} step={1} value={source.sampleSize??0} disabled={!source.enabled||source.sampleSize===null} onChange={e=>onChange({...source,sampleSize:Number(e.target.value)})}/>
    </label>
    <label className="flex gap-2 items-center min-h-8"><input type="checkbox" checked={source.sampleSize===null} disabled={!source.enabled} onChange={e=>onChange({...source,sampleSize:e.target.checked?null:20})}/>Unknown sample size</label>
    <label className="flex gap-2 items-center min-h-8"><input type="checkbox" checked={source.aggregationAllowed} disabled={!source.enabled} onChange={e=>onChange({...source,aggregationAllowed:e.target.checked})}/>Allow aggregation</label>
    <label className="flex gap-2 items-center min-h-8"><input type="checkbox" checked={source.analysisAllowed} disabled={!source.enabled} onChange={e=>onChange({...source,analysisAllowed:e.target.checked})}/>Allow analysis</label>
  </fieldset>;
}
function Result({title,metric}:{title:string;metric:UnifiedMetric}) {
  return <section className="rounded-xl border border-neutral-700 p-4 space-y-2 min-w-0">
    <h3 className="font-semibold">{title}</h3>
    <p className="text-3xl font-mono text-sky-300">{metric.display_value}</p>
    <dl className="grid grid-cols-2 gap-2 text-sm"><dt>Confidence</dt><dd>{metric.confidence}</dd><dt>Observations</dt><dd>{metric.source_count}</dd><dt>Independent origins</dt><dd>{metric.independent_source_count}</dd><dt>Aggregation sources</dt><dd>{metric.aggregation_source_count}</dd><dt>Method</dt><dd>{metric.aggregation_method}</dd><dt>Agreement</dt><dd>{metric.source_agreement}</dd></dl>
    {metric.has_conflict && <p className="text-amber-300 text-sm">{metric.conflict_description}</p>}
    <p className="text-xs text-neutral-300">{metric.source_count?metric.calculation_formula:'No valid synthetic observations.'}</p>
  </section>;
}
export function DataQualityLab() {
  const [input,setInput]=useState(defaultLabInput);
  const result=evaluateLab(input);
  return <section className="space-y-4 rounded-xl border border-neutral-800 bg-neutral-900/50 p-4 sm:p-6">
    <h2 className="text-xl font-bold">Interactive Data Quality Lab</h2>
    <p className="text-sm text-neutral-300">Fictional observations only. The actual StatisticsAggregator calculates both results. Confidence is a heuristic quality indicator, not a probability. Policy switches model fictional permissions, not real provider terms.</p>
    <div className="flex flex-wrap gap-2">
      <button type="button" className="border border-neutral-600 rounded px-3 py-2 hover:bg-neutral-800 min-h-10" onClick={()=>setInput(defaultLabInput())}>Reset experiment</button>
      <button type="button" className="border rounded px-3 py-2" onClick={()=>{const x=defaultLabInput();setInput({...x,a:{...x.a,value:25},b:{...x.b,value:85}})}}>Conflict example</button>
      <button type="button" className="border rounded px-3 py-2" onClick={()=>setInput({...defaultLabInput(),duplicate:true})}>Duplicate example</button>
    </div>
    <div className="grid md:grid-cols-2 gap-4">
      <SourceControls name="Synthetic source A" source={input.a} onChange={a=>setInput(prev=>({...prev,a}))}/>
      <SourceControls name="Synthetic source B" source={input.b} onChange={b=>setInput(prev=>({...prev,b}))}/>
    </div>
    <label className="flex gap-2 items-center"><input type="checkbox" checked={input.duplicate} onChange={e=>setInput(prev=>({...prev,duplicate:e.target.checked}))}/>B shares the underlying origin of A</label>
    <div className="grid md:grid-cols-2 gap-4" aria-live="off">
      <Result title="Display result" metric={result.display}/><Result title="Analysis result" metric={result.analysis}/>
    </div>
    <p role="status" className={result.analyticalUsable?'text-sky-300':'text-amber-300'}>Analytical metric policy: {result.analyticalUsable?'Eligible (individual metric only)':'Not eligible'}. Full analytical engines have additional evidence requirements.</p>
    {([{title:'Display diagnostics',rows:result.displayDiagnostics},{title:'Analysis diagnostics',rows:result.analysisDiagnostics}]).map(group=><div key={group.title} className="overflow-x-auto">
      <h3 className="font-semibold mb-2">{group.title}</h3>
      <table className="w-full text-left text-xs"><thead><tr>{['Source','Origin','Treatment','Mean weight'].map(h=><th key={h} scope="col" className="p-2">{h}</th>)}</tr></thead><tbody>{group.rows.map(row=><tr key={row.provider} className="border-t border-neutral-700"><td className="p-2">{row.provider}</td><td className="p-2">{row.origin}</td><td className="p-2">{row.status}</td><td className="p-2">{row.weight===null?'N/A':row.weight.toFixed(4)}</td></tr>)}</tbody></table>
    </div>)}
  </section>;
}
