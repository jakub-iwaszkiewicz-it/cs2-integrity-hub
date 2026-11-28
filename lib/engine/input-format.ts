import type { InputType } from '@/lib/types/player';

// Pure syntax recognition shared by browser and server. No I/O or credentials.
export function detectInputType(input: string): { type: InputType; cleaned: string } {
  const trimmed = input.trim();

  if (/^[0-9]{17}$/.test(trimmed)) return { type: 'STEAMID64', cleaned: trimmed };
  if (/^STEAM_[0-5]:[0-1]:[0-9]+$/i.test(trimmed)) return { type: 'STEAM_ID', cleaned: trimmed };
  if (/^\[?U:1:[0-9]+\]?$/i.test(trimmed)) return { type: 'STEAM_ID3', cleaned: trimmed };

  const profileMatch = trimmed.match(/^https?:\/\/(?:www\.)?steamcommunity\.com\/profiles\/([0-9]{17})\/?(?:[?#].*)?$/i);
  if (profileMatch) return { type: 'STEAM_PROFILE_URL', cleaned: profileMatch[1] };

  const vanityMatch = trimmed.match(/^https?:\/\/(?:www\.)?steamcommunity\.com\/id\/([a-zA-Z0-9_-]+)\/?(?:[?#].*)?$/i);
  if (vanityMatch) return { type: 'STEAM_VANITY_URL', cleaned: vanityMatch[1] };

  const faceitMatch = trimmed.match(/^https?:\/\/(?:www\.)?faceit\.com\/(?:[a-z]{2}\/)?players\/([a-zA-Z0-9_.-]+)\/?(?:[?#].*)?$/i);
  if (faceitMatch) return { type: 'FACEIT_PROFILE_URL', cleaned: faceitMatch[1] };

  const csstatsMatch = trimmed.match(/^https?:\/\/(?:www\.)?csstats\.gg\/player\/([0-9]{17})\/?(?:[?#].*)?$/i);
  if (csstatsMatch) return { type: 'CSSTATS_URL', cleaned: csstatsMatch[1] };

  const leetifyMatch = trimmed.match(/^https?:\/\/(?:www\.)?leetify\.com\/app\/profile\/([0-9]{17})\/?(?:[?#].*)?$/i);
  if (leetifyMatch) return { type: 'LEETIFY_URL', cleaned: leetifyMatch[1] };

  const directSteamIdPatterns = [
    /^https?:\/\/(?:www\.)?zerostrike\.lol\/player\/([0-9]{17})\/?(?:[?#].*)?$/i,
    /^https?:\/\/(?:www\.)?csrep\.gg\/player\/([0-9]{17})\/?(?:[?#].*)?$/i,
    /^https?:\/\/(?:www\.)?fullbuy\.gg\/inventory\/([0-9]{17})\/items\/?(?:[?#].*)?$/i,
    /^https?:\/\/(?:www\.)?reported\.gg\/profile\/([0-9]{17})\/?(?:[?#].*)?$/i,
    /^https?:\/\/(?:www\.)?cscheck\.in\/player\/([0-9]{17})\/?(?:[?#].*)?$/i,
    /^https?:\/\/(?:www\.)?cswat\.ch\/stats\/([0-9]{17})\/?(?:[?#].*)?$/i,
    /^https?:\/\/(?:www\.)?cs\.ninja\/player\/([0-9]{17})\/?(?:[?#].*)?$/i,
    /^https?:\/\/(?:www\.)?steamsets\.com\/profiles\/([0-9]{17})\/?(?:[?#].*)?$/i,
  ];
  for (const pattern of directSteamIdPatterns) {
    const match = trimmed.match(pattern);
    if (match) return { type: 'PROVIDER_STEAMID_URL', cleaned: match[1] };
  }

  const providerVanityPatterns = [
    /^https?:\/\/(?:www\.)?steamsets\.com\/@([a-zA-Z0-9_.-]+)\/?(?:[?#].*)?$/i,
    /^https?:\/\/(?:www\.)?csgrind\.com\/id\/([a-zA-Z0-9_.-]+)\/?(?:[?#].*)?$/i,
    /^https?:\/\/(?:www\.)?cs2tracker\.gg\/stats\/([a-zA-Z0-9_.-]+)\/?(?:[?#].*)?$/i,
    /^https?:\/\/(?:www\.)?profile-peek\.com\/id\/([a-zA-Z0-9_.-]+)\/?(?:[?#].*)?$/i,
    /^https?:\/\/(?:www\.)?csst\.at\/profile\/([a-zA-Z0-9_.-]+)\/?(?:[?#].*)?$/i,
    /^https?:\/\/(?:www\.)?ccstats\.net\/id\/([a-zA-Z0-9_.-]+)\/?(?:[?#].*)?$/i,
  ];
  for (const pattern of providerVanityPatterns) {
    const match = trimmed.match(pattern);
    if (match) return { type: 'PROVIDER_VANITY_URL', cleaned: match[1] };
  }

  try {
    const url = new URL(trimmed);
    if (/^(?:www\.)?fpsheaven\.com$/i.test(url.hostname) && url.pathname === '/pages/cs2report') {
      const target = url.searchParams.get('target');
      if (target && /^[a-zA-Z0-9_.-]+$/.test(target)) return { type: 'PROVIDER_VANITY_URL', cleaned: target };
    }
  } catch {
    // Not a URL. Continue with textual identifiers below.
  }

  const scopeMatch = trimmed.match(/^https?:\/\/(?:www\.)?app\.scope\.gg\/profile\/(\d+)\/?(?:[?#].*)?$/i);
  if (scopeMatch) return { type: 'SCOPE_PROFILE_URL', cleaned: scopeMatch[1] };

  const smurfScannerMatch = trimmed.match(/^https?:\/\/(?:www\.)?smurfscanner\.com\/player\/([a-zA-Z0-9_.-]+)\/?(?:[?#].*)?$/i);
  if (smurfScannerMatch) return { type: 'SMURFSCANNER_URL', cleaned: smurfScannerMatch[1] };

  if (/^[a-zA-Z0-9_.-]{3,32}$/.test(trimmed)) return { type: 'FACEIT_NICKNAME', cleaned: trimmed };
  return { type: 'UNKNOWN', cleaned: trimmed };
}
