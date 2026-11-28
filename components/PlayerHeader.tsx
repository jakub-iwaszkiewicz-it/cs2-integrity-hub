'use client';

import React, { useState } from 'react';
import { UnifiedPlayerProfile } from '@/lib/types/player';
import { ExternalLink, Copy, Check, ShieldAlert, ShieldCheck, ShieldQuestion, Clock, Calendar, Trophy } from 'lucide-react';

interface PlayerHeaderProps {
  profile: UnifiedPlayerProfile;
}

export const PlayerHeader: React.FC<PlayerHeaderProps> = ({ profile }) => {
  const [copied, setCopied] = useState(false);
  const steamBanDataAvailable = profile.vac_banned === false && profile.community_banned === false;
  const allBanDataAvailable = steamBanDataAvailable && profile.faceit_banned === false;
  const knownBanCount = Number(profile.vac_banned) + Number(profile.community_banned) + Number(profile.faceit_banned);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(profile.steam_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { setCopied(false); }
  };

  const avatarFallback = profile.nickname?.trim()?.charAt(0)?.toUpperCase() || '?';

  return (
    <div className="p-5 sm:p-6 bg-neutral-900/60 border border-neutral-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div className="flex items-start sm:items-center gap-4">
        <div className="relative shrink-0">
          {!profile.is_demo_mode && profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatar_url}
              alt={profile.nickname}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl border border-neutral-700/80 object-cover bg-neutral-950"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl border border-neutral-700/80 bg-neutral-950 flex items-center justify-center text-2xl font-bold text-neutral-500">
              {avatarFallback}
            </div>
          )}

          {profile.is_demo_mode ? null : profile.vac_banned || profile.community_banned ? (
            <span className="absolute -bottom-1.5 -right-1.5 p-1 bg-red-950 border border-red-700 text-red-400 rounded-md" title="Valve ban signal reported">
              <ShieldAlert className="w-3.5 h-3.5" />
            </span>
          ) : steamBanDataAvailable ? (
            <span className="absolute -bottom-1.5 -right-1.5 p-1 bg-emerald-950 border border-emerald-700 text-emerald-400 rounded-md" title="No integrated Valve ban signal reported">
              <ShieldCheck className="w-3.5 h-3.5" />
            </span>
          ) : (
            <span className="absolute -bottom-1.5 -right-1.5 p-1 bg-neutral-950 border border-neutral-700 text-neutral-400 rounded-md" title="Ban status could not be fully verified">
              <ShieldQuestion className="w-3.5 h-3.5" />
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">{profile.nickname}</h2>
            {profile.country_code && (
              <span className="text-xs font-mono text-neutral-400 px-1.5 py-0.5 bg-neutral-800 rounded">{profile.country_code}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-neutral-400">
            <span>{profile.is_demo_mode ? 'Scenario:' : 'SteamID64:'}</span>
            <span className="text-neutral-200 select-all break-all">{profile.steam_id}</span>
            <button onClick={handleCopyId} className="p-1 hover:text-white transition-colors rounded hover:bg-neutral-800" aria-label="Copy profile identifier" title="Copy identifier">
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-400 pt-0.5">
            {!profile.is_demo_mode && profile.profile_url && (<a href={profile.profile_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-sky-400 transition-colors">
              <span>Steam Community</span><ExternalLink className="w-3 h-3" />
            </a>)}

            {!profile.is_demo_mode && profile.faceit_nickname && (
              <>
                <span className="text-neutral-600">·</span>
                <a href={`https://www.faceit.com/en/players/${encodeURIComponent(profile.faceit_nickname)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-amber-400 transition-colors">
                  <span>FACEIT Profile</span><ExternalLink className="w-3 h-3" />
                </a>
              </>
            )}

            {profile.account_age_years !== null && (
              <><span className="text-neutral-600">·</span><span className="inline-flex items-center gap-1 text-neutral-400 font-mono"><Calendar className="w-3 h-3 text-neutral-500" /><span>{profile.account_age_years} yrs active</span></span></>
            )}

            {profile.cs2_hours !== null && (
              <><span className="text-neutral-600">·</span><span className="inline-flex items-center gap-1 text-neutral-400 font-mono"><Clock className="w-3 h-3 text-neutral-500" /><span>{profile.cs2_hours.toLocaleString()} hrs</span></span></>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 pt-4 md:pt-0 border-t md:border-t-0 border-neutral-800">
        <div className="flex-1 sm:flex-none px-4 py-3 bg-neutral-950/80 border border-neutral-800 rounded-lg min-w-[140px]">
          <div className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider flex items-center justify-between"><span>CS2 Premier</span><Trophy className="w-3.5 h-3.5 text-purple-400" /></div>
          <div className="mt-1 text-lg font-bold font-mono tabular-nums text-purple-300">{profile.premier_rating !== null ? profile.premier_rating.toLocaleString() : 'Unranked'}</div>
          <div className="text-[10px] text-neutral-500 truncate font-mono mt-0.5">{profile.premier_rank_tier}</div>
        </div>

        <div className="flex-1 sm:flex-none px-4 py-3 bg-neutral-950/80 border border-neutral-800 rounded-lg min-w-[140px]">
          <div className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider flex items-center justify-between"><span>FACEIT</span><span className="w-2 h-2 rounded-full bg-amber-500" /></div>
          <div className="mt-1 text-lg font-bold font-mono tabular-nums text-amber-300">{profile.faceit_elo !== null ? `${profile.faceit_elo} ELO` : 'No ELO'}</div>
          <div className="text-[10px] text-neutral-500 font-mono mt-0.5">{profile.faceit_level !== null ? `Level ${profile.faceit_level}` : 'Unregistered / unavailable'}</div>
        </div>

        <div className="flex-1 sm:flex-none px-4 py-3 bg-neutral-950/80 border border-neutral-800 rounded-lg min-w-[150px]">
          <div className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider">{profile.is_demo_mode ? 'Simulated restrictions' : 'Ban Signals'}</div>
          <div className="mt-1 text-sm font-semibold font-mono">
            {knownBanCount > 0 ? <span className="text-red-400">{knownBanCount} {profile.is_demo_mode ? 'simulated' : 'integrated'} signal{knownBanCount === 1 ? '' : 's'}</span> : allBanDataAvailable ? <span className="text-emerald-400">None reported</span> : <span className="text-neutral-400">Verification partial</span>}
          </div>
          <div className="text-[10px] text-neutral-500 font-mono mt-0.5">VAC · Community · FACEIT</div>
        </div>
      </div>
    </div>
  );
};
