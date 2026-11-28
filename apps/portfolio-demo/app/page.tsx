'use client';

import { useState } from 'react';
import { listScenarios, getScenario } from '../../../lib/sandbox/scenarios';
import { SandboxDataSource } from '../../../lib/data-source/sandbox-source';
import { buildSandboxProfile } from '../../../lib/sandbox/profile-builder';
import { ProfileDashboard } from '../../../components/ProfileDashboard';
import { DataQualityLab } from '../../../components/DataQualityLab';
import { Navbar } from '../../../components/Navbar';

const source = new SandboxDataSource();
const scenarios = listScenarios();

export default function SandboxPage() {
  const [profile, setProfile] = useState(() => buildSandboxProfile(scenarios[0]));
  const [tab, setTab] = useState('overview');
  const [error, setError] = useState('');
  function select(id: string) {
    const scenario = getScenario(id);
    if (!scenario) { setError('Unknown synthetic scenario.'); return; }
    setProfile(buildSandboxProfile(scenario));
    setError('');
  }
  async function compare(id: string) {
    try { return await source.getProfile(id); } catch { return null; }
  }
  return <div className="min-h-screen bg-neutral-950 text-neutral-100">
    <a href="#sandbox-main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-neutral-950 focus:p-3">Skip to sandbox content</a>
    <Navbar synthetic currentTab={tab} onSelectTab={setTab} availableSourcesCount={profile.available_sources_count} onRefresh={()=>select(profile.canonical_id)} />
    <main id="sandbox-main" tabIndex={-1} className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <h1 className="text-2xl font-bold">CS2 Integrity Hub - Interactive Sandbox</h1>
      <p className="border border-sky-800 bg-sky-950/30 rounded-lg p-3 text-sm text-sky-200" role="note">SANDBOX · SYNTHETIC DATA ONLY. All identities, metrics, ranks and restrictions are fictional. No live queries. Heuristics are not verdicts.</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2" role="group" aria-label="Synthetic scenarios">
        {scenarios.map(s=><button key={s.id} type="button" aria-pressed={profile.canonical_id===s.id} onClick={()=>select(s.id)} className={`border rounded-lg p-3 text-left text-sm focus-visible:ring-2 focus-visible:ring-sky-400 ${profile.canonical_id===s.id?'border-sky-400 bg-sky-950':'border-neutral-800 bg-neutral-900'}`}>{s.nickname}</button>)}
      </div>
      <p role="status" className="text-sm text-neutral-400">{getScenario(profile.canonical_id)?.description}</p>
      {error && <p role="alert">{error}</p>}
      {tab === 'lab' ? <DataQualityLab /> : <ProfileDashboard key={profile.canonical_id} profile={profile} activeTab={tab} onSelectTab={setTab} onSearchPlayerB={compare} onRefresh={()=>select(profile.canonical_id)} scenarioOptions={scenarios}/>}
    </main>
  </div>;
}
