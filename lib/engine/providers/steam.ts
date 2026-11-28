import { safeProviderFetch } from './http-safety';
// Steam Web API & Public Steam Community Adapter

import { ProviderAdapter, ProviderFetchResult } from './types';
import { ProviderHealth } from '@/lib/types/player';
import { flattenPrimitiveFields } from './utils';
import { steamBanFlags } from '../ban-status';

const STEAM_API = 'https://api.steampowered.com';
const CS2_APP_ID = 730;
type AnyRecord = Record<string, any>;

export class SteamProviderAdapter implements ProviderAdapter {
  readonly id = 'steam';
  readonly name = 'Steam Web API & Community';
  readonly endpoint_url = STEAM_API;
  readonly integration_type = 'OFFICIAL_API';
  readonly source_role = 'DIRECT' as const;
  readonly requires_auth = false;
  readonly default_reliability = 0.98;

  isConfigured(): boolean {
    return true;
  }

  async healthCheck(): Promise<ProviderHealth> {
    const hasKey = Boolean(process.env.STEAM_API_KEY);
    return {
      id: this.id,
      name: this.name,
      status: 'AVAILABLE',
      transport_status: 'NOT_TESTED',
      player_data_status: 'NOT_SUPPORTED',
      integration_type: this.integration_type,
      source_role: this.source_role,
      requires_auth: false,
      is_configured: true,
      latency_ms: 0,
      last_fetched_at: null,
      last_error: null,
      reliability_score: this.default_reliability,
      description: hasKey
        ? 'Steam Web API configured. Identity, bans, level and visible CS2 playtime can be queried.'
        : 'Steam Community public fallback only. Add STEAM_API_KEY for bans, level and playtime.',
      endpoint_url: this.endpoint_url,
    };
  }

  async fetchPlayerData(steamId: string, signal?: AbortSignal): Promise<ProviderFetchResult> {
    const start = Date.now();
    const now = new Date().toISOString();
    const apiKey = process.env.STEAM_API_KEY;

    if (!apiKey) return this.fetchPublicProfile(steamId, signal, start, now);

    try {
      const profileUrl = `${STEAM_API}/ISteamUser/GetPlayerSummaries/v0002/?key=${encodeURIComponent(apiKey)}&steamids=${encodeURIComponent(steamId)}`;
      const bansUrl = `${STEAM_API}/ISteamUser/GetPlayerBans/v1/?key=${encodeURIComponent(apiKey)}&steamids=${encodeURIComponent(steamId)}`;
      const levelUrl = `${STEAM_API}/IPlayerService/GetSteamLevel/v1/?key=${encodeURIComponent(apiKey)}&steamid=${encodeURIComponent(steamId)}`;
      const gamesUrl = `${STEAM_API}/IPlayerService/GetOwnedGames/v1/?key=${encodeURIComponent(apiKey)}&steamid=${encodeURIComponent(steamId)}&include_appinfo=0&include_played_free_games=1&appids_filter[0]=${CS2_APP_ID}`;
      const statsUrl = `${STEAM_API}/ISteamUserStats/GetUserStatsForGame/v2/?key=${encodeURIComponent(apiKey)}&steamid=${encodeURIComponent(steamId)}&appid=${CS2_APP_ID}`;

      const [profileSettled, bansSettled, levelSettled, gamesSettled, statsSettled] = await Promise.allSettled([
        safeProviderFetch(profileUrl, { signal }),
        safeProviderFetch(bansUrl, { signal }),
        safeProviderFetch(levelUrl, { signal }),
        safeProviderFetch(gamesUrl, { signal }),
        safeProviderFetch(statsUrl, { signal }),
      ]);

      const profileRes = profileSettled.status === 'fulfilled' ? profileSettled.value : null;
      if (!profileRes || !profileRes.ok) {
        if (profileRes?.status === 429) return this.empty(start, now, 429, 'RATE_LIMITED', 'Steam rate limit reached.');
        return this.fetchPublicProfile(steamId, signal, start, now);
      }

      const profileBody = await profileRes.json() as AnyRecord;
      const player = profileBody.response?.players?.[0] as AnyRecord | undefined;
      if (!player) return this.empty(start, now, 404, 'CONNECTED', 'Steam profile not found or unavailable.');

      let vacBanned: boolean | null = null;
      let communityBanned: boolean | null = null;
      let banCount = 0;
      let steamLevel: number | undefined;
      let cs2Hours: number | undefined;
      let statsRaw: Record<string, number> = {};

      if (bansSettled.status === 'fulfilled' && bansSettled.value.ok) {
        const body = await bansSettled.value.json().catch(() => null) as AnyRecord | null;
        const flags = steamBanFlags(body, steamId);
        vacBanned = flags.vac;
        communityBanned = flags.community;
        const ban = Array.isArray(body?.players) ? body!.players.find((row: AnyRecord) => row?.SteamId === steamId) : undefined;
        if (ban) banCount = Number(ban.NumberOfVACBans ?? 0) + Number(ban.NumberOfGameBans ?? 0);
      }

      if (levelSettled.status === 'fulfilled' && levelSettled.value.ok) {
        const body = await levelSettled.value.json() as AnyRecord;
        const level = Number(body.response?.player_level);
        if (Number.isFinite(level)) steamLevel = level;
      }

      if (gamesSettled.status === 'fulfilled' && gamesSettled.value.ok) {
        const body = await gamesSettled.value.json() as AnyRecord;
        const games = Array.isArray(body.response?.games) ? body.response.games : [];
        const cs2 = games.find((game: AnyRecord) => Number(game.appid) === CS2_APP_ID);
        const minutes = Number(cs2?.playtime_forever);
        if (Number.isFinite(minutes)) cs2Hours = Number((minutes / 60).toFixed(1));
      }

      if (statsSettled.status === 'fulfilled' && statsSettled.value.ok) {
        const body = await statsSettled.value.json() as AnyRecord;
        const stats = Array.isArray(body.playerstats?.stats) ? body.playerstats.stats : [];
        statsRaw = Object.fromEntries(
          stats
            .filter((entry: AnyRecord) => typeof entry?.name === 'string' && Number.isFinite(Number(entry?.value)))
            .map((entry: AnyRecord) => [String(entry.name), Number(entry.value)])
        );
      }

      const createdAt = player.timecreated ? new Date(Number(player.timecreated) * 1000).toISOString() : undefined;
      const rawPayload = flattenPrimitiveFields({
        profile: {
          personaname: player.personaname,
          profileurl: player.profileurl,
          timecreated: player.timecreated,
          communityvisibilitystate: player.communityvisibilitystate,
          loccountrycode: player.loccountrycode,
        },
        bans: { vac_banned: vacBanned, community_banned: communityBanned, ban_count: banCount },
        steam_level: steamLevel,
        cs2_hours: cs2Hours,
        cs2_lifetime_stats: statsRaw,
      }, '', {}, 4);

      return {
        provider_id: this.id,
        provider_name: this.name,
        status: 'AVAILABLE',
        transport_status: 'CONNECTED',
        player_data_status: 'DATA_AVAILABLE',
        http_status: 200,
        latency_ms: Date.now() - start,
        fetched_at: now,
        raw_profile: {
          nickname: player.personaname,
          avatar_url: player.avatarfull,
          profile_url: player.profileurl || `https://steamcommunity.com/profiles/${steamId}`,
          account_created_at: createdAt,
          steam_level: steamLevel,
          cs2_hours: cs2Hours,
          vac_banned: vacBanned,
          community_banned: communityBanned,
          ban_count: banCount,
          country_code: player.loccountrycode,
          steam_vanity: typeof player.profileurl === 'string' ? player.profileurl.match(/steamcommunity\.com\/id\/([^/?#]+)/i)?.[1] : undefined,
        },
        metrics: [],
        matches: [],
        raw_field_count: Object.keys(rawPayload).length,
        canonical_metric_count: 0,
        raw_payload_sanitized: rawPayload,
        unmapped_fields: Object.keys(statsRaw).map((key) => `cs2_lifetime_stats.${key}`),
        source_role: this.source_role,
      data_coverage: cs2Hours !== undefined ? 0.8 : 0.55,
      };
    } catch (err) {
      return this.empty(start, now, 0, 'ERROR', 'Steam request failed.');
    }
  }

  private async fetchPublicProfile(
    steamId: string,
    signal: AbortSignal | undefined,
    start: number,
    now: string
  ): Promise<ProviderFetchResult> {
    try {
      const res = await safeProviderFetch(`https://steamcommunity.com/profiles/${steamId}/?xml=1`, {
        signal,
        headers: { 'User-Agent': 'CS2-Player-Integrity-Hub/2.0' },
      });
      if (!res.ok) return this.empty(start, now, res.status, 'ERROR', `Steam Community returned HTTP ${res.status}.`);
      const text = await res.text();
      const findCdata = (tag: string) => text.match(new RegExp(`<${tag}><!\\[CDATA\\[(.*?)\\]\\]></${tag}>`))?.[1];
      const findText = (tag: string) => text.match(new RegExp(`<${tag}>(.*?)</${tag}>`))?.[1];
      const nickname = findCdata('steamID') || `Player ${steamId.slice(-4)}`;
      const avatar = findCdata('avatarFull') || '';
      const customUrl = findCdata('customURL') || undefined;
      const profileUrl = findCdata('steamID64') ? `https://steamcommunity.com/profiles/${steamId}` : `https://steamcommunity.com/profiles/${steamId}`;
      const vacBanned = null; // Public XML is not authoritative ban verification.
      const privacy = findText('privacyState');
      const raw = { nickname, avatar, vacBanned, privacy };

      return {
        provider_id: this.id,
        provider_name: this.name,
        status: 'PARTIAL',
        transport_status: 'CONNECTED',
        player_data_status: privacy === 'private' ? 'PRIVATE' : 'PARTIAL_DATA',
        http_status: 200,
        latency_ms: Date.now() - start,
        fetched_at: now,
        raw_profile: { nickname, avatar_url: avatar, profile_url: customUrl ? `https://steamcommunity.com/id/${encodeURIComponent(customUrl)}/` : profileUrl, steam_vanity: customUrl, vac_banned: vacBanned, community_banned: null },
        metrics: [],
        matches: [],
        raw_field_count: Object.keys(raw).length,
        canonical_metric_count: 0,
        raw_payload_sanitized: raw,
        unmapped_fields: [],
        error: 'STEAM_API_KEY is not configured; only public Community profile data is available.',
        source_role: this.source_role,
      data_coverage: 0.35,
      };
    } catch (err) {
      return this.empty(start, now, 0, 'ERROR', 'Steam Community fallback failed.');
    }
  }

  private empty(
    start: number,
    now: string,
    httpStatus: number,
    transport: ProviderFetchResult['transport_status'],
    error: string
  ): ProviderFetchResult {
    return {
      provider_id: this.id,
      provider_name: this.name,
      status: transport === 'RATE_LIMITED' ? 'RATE_LIMITED' : 'ERROR',
      transport_status: transport,
      player_data_status: 'NO_PLAYER_DATA',
      http_status: httpStatus || undefined,
      latency_ms: Date.now() - start,
      fetched_at: now,
      raw_profile: {},
      metrics: [],
      matches: [],
      raw_field_count: 0,
      canonical_metric_count: 0,
      raw_payload_sanitized: {},
      unmapped_fields: [],
      error,
      source_role: this.source_role,
      data_coverage: 0,
    };
  }
}
