import { detectInputType } from './input-format';
import { safeProviderFetch } from './providers/http-safety';
// CS2 Player Integrity Hub - Identity Resolution Engine
// Resolves user input to a canonical SteamID64 using direct parsing or authoritative APIs.

import { liveQueriesEnabled, validLookup } from './query-policy';
import { steamAccountTo64, isIndividualSteam64 } from './input-validation';
import { IdentityResolution, InputType } from '@/lib/types/player';

const STEAM_API_BASE = 'https://api.steampowered.com';
const FACEIT_API_BASE = 'https://open.faceit.com/data/v4';
const FETCH_TIMEOUT_MS = 8000;

type JsonRecord = Record<string, any>;

async function fetchJson(url: string, headers: Record<string, string> = {}): Promise<{ status: number; data: JsonRecord | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await safeProviderFetch(url, {
      headers: { Accept: 'application/json', ...headers },
      signal: controller.signal,
      cache: 'no-store',
    });
    const data = response.ok ? (await response.json()) as JsonRecord : null;
    return { status: response.status, data };
  } finally {
    clearTimeout(timer);
  }
}

function directResolution(input: string, type: InputType, steamId: string, method: string): IdentityResolution {
  return {
    input_raw: input,
    detected_type: type,
    canonical_steam_id: steamId,
    provider: 'steam',
    provider_player_id: steamId,
    nickname: '',
    avatar_url: '',
    profile_url: `https://steamcommunity.com/profiles/${steamId}`,
    resolution_method: method,
    confidence: 1,
    state: 'CONFIRMED',
    resolved_at: new Date().toISOString(),
    aliases: [],
  };
}

function unresolved(input: string, type: InputType, cleaned: string, method: string, reasonState: 'AMBIGUOUS' | 'NOT_FOUND' = 'NOT_FOUND'): IdentityResolution {
  return {
    input_raw: input,
    detected_type: type,
    canonical_steam_id: '',
    provider: type === 'FACEIT_NICKNAME' || type === 'FACEIT_PROFILE_URL' ? 'faceit' : 'manual',
    provider_player_id: cleaned,
    nickname: cleaned,
    avatar_url: '',
    profile_url: '',
    resolution_method: method,
    confidence: 0,
    state: reasonState,
    resolved_at: new Date().toISOString(),
    aliases: [],
  };
}

export class IdentityResolver {
  public static steam2ToSteam64(steam2: string): string | null {
    const match = steam2.trim().match(/^STEAM_[0-5]:([0-1]):([0-9]+)$/i);
    if (!match) return null;
    const authServer = BigInt(match[1]);
    const authId = BigInt(match[2]);
    return steamAccountTo64(authId * BigInt('2') + authServer);
  }

  public static steam3ToSteam64(steam3: string): string | null {
    const trimmed = steam3.trim();
    if (trimmed.startsWith('[') !== trimmed.endsWith(']')) return null;
    const clean = trimmed.replace(/^\[|\]$/g, '');
    const match = clean.match(/^U:1:([0-9]+)$/i);
    if (!match) return null;
    return steamAccountTo64(BigInt(match[1]));
  }

  public static detectInputType(input: string): { type: InputType; cleaned: string } {
    return detectInputType(input);
  }

  private static async resolveSteamVanity(input: string, vanity: string): Promise<IdentityResolution> {
    if (!liveQueriesEnabled()) return unresolved(input, 'STEAM_VANITY_URL', vanity, 'LIVE_QUERIES_DISABLED');
    const key = process.env.STEAM_API_KEY;
    if (!key) return unresolved(input, 'STEAM_VANITY_URL', vanity, 'STEAM_API_KEY_REQUIRED_FOR_VANITY');

    try {
      const url = `${STEAM_API_BASE}/ISteamUser/ResolveVanityURL/v1/?key=${encodeURIComponent(key)}&vanityurl=${encodeURIComponent(vanity)}&url_type=1`;
      const { status, data } = await fetchJson(url);
      const steamId = data?.response?.steamid;
      if (status === 200 && isIndividualSteam64(steamId)) {
        return directResolution(input, 'STEAM_VANITY_URL', steamId, 'STEAM_RESOLVE_VANITY_URL_API');
      }
      return unresolved(input, 'STEAM_VANITY_URL', vanity, `STEAM_VANITY_NOT_RESOLVED_HTTP_${status}`);
    } catch (error) {
      return unresolved(input, 'STEAM_VANITY_URL', vanity, error instanceof Error && error.name === 'AbortError' ? 'STEAM_VANITY_TIMEOUT' : 'STEAM_VANITY_ERROR');
    }
  }

  private static async resolveFaceitNickname(input: string, type: 'FACEIT_NICKNAME' | 'FACEIT_PROFILE_URL', nickname: string): Promise<IdentityResolution> {
    if (!liveQueriesEnabled()) return unresolved(input, type, nickname, 'LIVE_QUERIES_DISABLED');
    const key = process.env.FACEIT_API_KEY;
    if (!key) return unresolved(input, type, nickname, 'FACEIT_API_KEY_REQUIRED_FOR_NICKNAME');

    try {
      const url = `${FACEIT_API_BASE}/players?nickname=${encodeURIComponent(nickname)}&game=cs2`;
      const { status, data } = await fetchJson(url, { Authorization: `Bearer ${key}` });
      const steamId = data?.games?.cs2?.game_player_id;
      if (status === 200 && isIndividualSteam64(steamId)) {
        return {
          input_raw: input,
          detected_type: type,
          canonical_steam_id: steamId,
          provider: 'faceit',
          provider_player_id: String(data?.player_id ?? nickname),
          nickname: String(data?.nickname ?? nickname),
          avatar_url: typeof data?.avatar === 'string' ? data.avatar : '',
          profile_url: typeof data?.faceit_url === 'string' ? data.faceit_url : `https://www.faceit.com/en/players/${encodeURIComponent(nickname)}`,
          resolution_method: 'FACEIT_DATA_API_NICKNAME_TO_STEAMID64',
          confidence: 1,
          state: 'CONFIRMED',
          resolved_at: new Date().toISOString(),
          aliases: [],
        };
      }
      return unresolved(input, type, nickname, `FACEIT_NICKNAME_NOT_RESOLVED_HTTP_${status}`);
    } catch (error) {
      return unresolved(input, type, nickname, error instanceof Error && error.name === 'AbortError' ? 'FACEIT_RESOLUTION_TIMEOUT' : 'FACEIT_RESOLUTION_ERROR');
    }
  }

  public static async resolve(input: string): Promise<IdentityResolution> {
    if (!validLookup(input)) return unresolved('', 'UNKNOWN', '', 'INVALID_INPUT');
    const { type, cleaned } = this.detectInputType(input);

    if (type === 'STEAMID64' || type === 'STEAM_PROFILE_URL' || type === 'CSSTATS_URL' || type === 'LEETIFY_URL' || type === 'PROVIDER_STEAMID_URL') {
      return isIndividualSteam64(cleaned)
        ? directResolution(input, type, cleaned, 'DIRECT_STEAMID64_PARSED')
        : unresolved(input, type, cleaned, 'INVALID_STEAMID64');
    }

    if (type === 'STEAM_ID') {
      const steamId = this.steam2ToSteam64(cleaned);
      return steamId
        ? directResolution(input, type, steamId, 'STEAM2_ARITHMETIC_CONVERSION')
        : unresolved(input, type, cleaned, 'INVALID_STEAM2');
    }

    if (type === 'STEAM_ID3') {
      const steamId = this.steam3ToSteam64(cleaned);
      return steamId
        ? directResolution(input, type, steamId, 'STEAM3_ACCOUNT_ID_EXPANSION')
        : unresolved(input, type, cleaned, 'INVALID_STEAM3');
    }

    if (type === 'STEAM_VANITY_URL') return this.resolveSteamVanity(input, cleaned);
    if (type === 'PROVIDER_VANITY_URL') return unresolved(input, type, cleaned, 'PROVIDER_ALIAS_UNVERIFIED', 'AMBIGUOUS');
    if (type === 'SCOPE_PROFILE_URL') {
      try {
        const steamId = steamAccountTo64(BigInt(cleaned));
        return steamId ? directResolution(input, type, steamId, 'SCOPE_ACCOUNT_ID_TO_STEAMID64') : unresolved(input, type, cleaned, 'INVALID_SCOPE_ACCOUNT_ID');
      } catch {
        return unresolved(input, type, cleaned, 'INVALID_SCOPE_ACCOUNT_ID');
      }
    }
    if (type === 'SMURFSCANNER_URL') return this.resolveFaceitNickname(input, 'FACEIT_PROFILE_URL', cleaned);
    if (type === 'FACEIT_PROFILE_URL' || type === 'FACEIT_NICKNAME') return this.resolveFaceitNickname(input, type, cleaned);

    return unresolved(input, 'UNKNOWN', cleaned, 'UNRECOGNIZED_INPUT');
  }
}
