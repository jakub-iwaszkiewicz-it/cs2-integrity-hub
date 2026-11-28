'use client';

import { useState } from 'react';
import { listScenarios } from '../../../lib/sandbox/scenarios';
import { SandboxDataSource } from '../../../lib/data-source/sandbox-source';
import type { UnifiedPlayerProfile } from '../../../lib/types/player';

const source = new SandboxDataSource();

export default function FoundationProbe() {
  const [profile, setProfile] = useState<UnifiedPlayerProfile | null>(null);
  const [error, setError] = useState('');
  async function select(id: string) {
    try {
      setProfile(await source.getProfile(id));
      setError('');
    } catch {
      setError('Synthetic scenario unavailable.');
    }
  }
  return (
    <main>
      <h1>Portfolio Sandbox - Synthetic Profile Probe</h1>
      <p>Fictional scenarios only. No live provider access. Heuristics are not verdicts.</p>
      {listScenarios().map(s => <button key={s.id} type="button" onClick={() => void select(s.id)}>{s.nickname}</button>)}
      {error && <p role="alert">{error}</p>}
      {profile && <section aria-live="polite">
        <h2>{profile.nickname} - SYNTHETIC</h2>
        <p>ADR: {profile.unified_metrics.adr.display_value}</p>
        <p>Skill index: {profile.skill_report.heuristic_skill_index ?? 'N/A'}</p>
        <p>Integrity anomaly index: {profile.integrity_report.anomaly_score ?? 'N/A'}</p>
      </section>}
    </main>
  );
}
