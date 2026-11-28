'use client';

import React from 'react';
import { UnifiedPlayerProfile } from '@/lib/types/player';
import { ExternalLink } from 'lucide-react';

export function LeetifyAttribution({ profile }: { profile: UnifiedPlayerProfile }) {
  const source = profile.provider_statuses.find((provider) => provider.id === 'leetify');
  const hasData = source?.player_data_status === 'DATA_AVAILABLE' || source?.player_data_status === 'PARTIAL_DATA';
  if (!hasData) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border border-neutral-800 bg-neutral-900/40 text-[10px] font-mono text-neutral-400">
      <span>Data Provided by Leetify. Leetify values are preserved as direct source observations and are not cross-provider averaged.</span>
      <a
        href={`https://leetify.com/app/profile/${encodeURIComponent(profile.steam_id)}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300"
      >
        <span>View on Leetify</span><ExternalLink className="w-3 h-3" />
      </a>
    </div>
  );
}
