'use client';

import React from 'react';
import { UploadCloud, ShieldCheck, ServerCog, CheckCircle2 } from 'lucide-react';

export const DemoAnalysisView: React.FC<{ synthetic?: boolean }> = ({ synthetic = false }) => {
  return (
    <div className="w-full space-y-6">
      <div className="border-b border-neutral-800 pb-3">
        <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
          <UploadCloud className="w-4 h-4 text-sky-400" />
          <span>CS2 Demo Analysis</span>
        </h2>
        <p className="text-xs text-neutral-400 mt-0.5">{synthetic ? 'The static sandbox has no upload endpoint or DEM parser.' : 'Real .dem telemetry is deliberately disabled until a dedicated parser worker is connected.'}</p>
      </div>

      <div className="p-6 bg-neutral-900/60 border border-neutral-800 rounded-xl grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-start gap-3">
            <ServerCog className="w-6 h-6 text-amber-400 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-white">REQUIRES LOCAL DEM WORKER</div>
              <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                The original prototype generated simulated map names, player rows and suspicious events. That behavior has been removed. This build will never pretend that a filename-only upload was parsed.
              </p>
            </div>
          </div>

          <div className="p-4 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-neutral-400 leading-relaxed">
            Planned pipeline: validated binary upload, SHA-256 checksum, isolated worker, demoparser2/AWPY extraction, real round/player events, derived aim and movement features, then evidence-gated anomaly analysis.
          </div>
        </div>

        <div className="lg:col-span-5 space-y-2">
          {[
            'No synthetic DEM data',
            'No fabricated suspicious events',
            'No filename-only fake parsing',
            synthetic ? 'Fictional observations remain available independently' : 'Provider telemetry remains available independently',
          ].map((item) => (
            <div key={item} className="flex items-center gap-2 text-xs text-neutral-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{item}</span>
            </div>
          ))}
          <div className="pt-3 flex items-center gap-2 text-[11px] font-mono text-neutral-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{synthetic ? 'STATUS: OFFLINE SANDBOX / NO API' : 'STATUS: SAFE STUB / 501 API'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
