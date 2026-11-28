import type { BanStatus, BanStatuses } from '@/lib/types/player';

export function confirmedBoolean(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

export function steamBanFlags(payload: unknown, steamId: string): { vac: boolean | null; community: boolean | null } {
  const players = (payload as { players?: unknown } | null)?.players;
  const row = Array.isArray(players) ? players.find((p) => p && typeof p === 'object' && p.SteamId === steamId) : undefined;
  return { vac: confirmedBoolean(row?.VACBanned), community: confirmedBoolean(row?.CommunityBanned) };
}

// An unrecognized record or incomplete page cannot confirm absence of restrictions.
export function faceitBanFlag(payload: unknown, now = Date.now()): boolean | null {
  const items = (payload as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) return null;
  let unknown = items.length >= 100;
  for (const item of items) {
    if (!item || typeof item !== 'object') { unknown = true; continue; }
    const raw = item.ends_at ?? item.endsAt;
    if (raw === null || raw === undefined || raw === '') { unknown = true; continue; }
    const numeric = typeof raw === 'number' || (typeof raw === 'string' && raw.trim() !== '') ? Number(raw) : NaN;
    const end = Number.isFinite(numeric) ? (numeric > 1e12 ? numeric : numeric * 1000) : typeof raw === 'string' ? Date.parse(raw) : NaN;
    if (!Number.isFinite(end) || end <= 0) { unknown = true; continue; }
    if (end > now) return true;
  }
  return unknown ? null : false;
}

export function banStatus(value: boolean | null): BanStatus {
  return value === true ? 'BANNED' : value === false ? 'NOT_BANNED' : 'UNKNOWN';
}

export function banStatuses(vac: boolean | null, community: boolean | null, faceit: boolean | null): BanStatuses {
  return { vac: banStatus(vac), community: banStatus(community), faceit: banStatus(faceit) };
}
