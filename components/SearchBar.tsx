'use client';

import React, { useState } from 'react';
import { Search, Loader2, ArrowRight } from 'lucide-react';
import { IdentityResolver } from '@/lib/engine/identity-resolver';
import { InputType } from '@/lib/types/player';

interface SearchBarProps {
  onSearch: (input: string) => void;
  isLoading?: boolean;
  initialValue?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  onSearch,
  isLoading = false,
  initialValue = '',
}) => {
  const [query, setQuery] = useState(initialValue);
  const detectedType: InputType = query.trim()
    ? IdentityResolver.detectInputType(query).type
    : 'UNKNOWN';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim());
    }
  };

  const getTypeLabel = (type: InputType) => {
    switch (type) {
      case 'STEAMID64':
        return 'Format: 64-bit Steam ID';
      case 'STEAM_ID':
        return 'Format: Legacy SteamID (STEAM_0:X:Y)';
      case 'STEAM_ID3':
        return 'Format: SteamID3 ([U:1:Y])';
      case 'STEAM_PROFILE_URL':
        return 'Format: Steam Community Profile URL';
      case 'STEAM_VANITY_URL':
        return 'Format: Steam Vanity Custom URL';
      case 'FACEIT_PROFILE_URL':
        return 'Format: FACEIT Player URL';
      case 'FACEIT_NICKNAME':
        return 'Format: FACEIT / Steam Nickname';
      case 'CSSTATS_URL':
        return 'Format: csstats.gg URL';
      case 'LEETIFY_URL':
        return 'Format: Leetify URL';
      default:
        return null;
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      <form onSubmit={handleSubmit} className="relative">
        <div className="relative flex items-center">
          <Search className="absolute left-4 w-5 h-5 text-neutral-500 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ENTER STEAM ID, STEAMID64, PLAYER URL OR FACEIT PROFILE"
            disabled={isLoading}
            className="w-full h-14 pl-12 pr-32 bg-neutral-900/90 border border-neutral-800 hover:border-neutral-700 focus:border-sky-500 rounded-xl text-neutral-100 placeholder:text-neutral-500 placeholder:text-xs sm:placeholder:text-sm text-sm sm:text-base font-mono focus:outline-none transition-all shadow-inner"
          />

          <button
            type="submit"
            disabled={!query.trim() || isLoading}
            className="absolute right-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-neutral-950 font-semibold text-xs sm:text-sm rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shadow-sm"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Resolving...</span>
              </>
            ) : (
              <>
                <span>Search</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>

        {/* Real-time Format Detection feedback */}
        {query.trim() && (
          <div className="flex items-center gap-2 mt-2 px-2 text-xs font-mono text-neutral-400">
            <span>Input Analysis:</span>
            {getTypeLabel(detectedType) ? (
              <span className="text-sky-400 font-medium">{getTypeLabel(detectedType)}</span>
            ) : (
              <span className="text-amber-400">Unrecognized structure — will attempt fuzzy lookup</span>
            )}
          </div>
        )}
      </form>

    </div>
  );
};
