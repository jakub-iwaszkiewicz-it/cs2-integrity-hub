import { safeProviderFetch } from './http-safety';
import { parseNumeric } from './utils';

export interface PublicHtmlFetchResult {
  ok: boolean;
  url: string;
  status: number;
  html: string;
  text: string;
  blocked: boolean;
  blocked_reason?: string;
}

const BOT_MARKERS = [
  'cf-chl-',
  'cloudflare ray id',
  'checking your browser',
  'verify you are human',
  'human verification',
  'captcha',
  'access denied',
  'enable javascript and cookies to continue',
];

export function htmlToText(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&deg;|&#176;/gi, '°')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#x2F;/gi, '/')
    .replace(/&#x27;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function isBlockedPage(html: string, text?: string): { blocked: boolean; reason?: string } {
  const haystack = `${html.slice(0, 12000)} ${text ?? ''}`.toLowerCase();
  const marker = BOT_MARKERS.find((item) => haystack.includes(item));
  return marker ? { blocked: true, reason: marker } : { blocked: false };
}

export async function fetchPublicHtml(
  candidateUrls: string[],
  signal?: AbortSignal
): Promise<PublicHtmlFetchResult> {
  let last: PublicHtmlFetchResult = {
    ok: false,
    url: candidateUrls[0] ?? '',
    status: 0,
    html: '',
    text: '',
    blocked: false,
  };

  for (const url of candidateUrls) {
    try {
      const response = await safeProviderFetch(url, {
        signal,
        redirect: 'manual',
        cache: 'no-store',
        headers: {
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.8',
          'User-Agent': 'Mozilla/5.0 (compatible; CS2-Player-Integrity-Hub/0.4; +local-research-tool)',
        },
      });
      const html = await response.text();
      const text = htmlToText(html);
      const blocked = isBlockedPage(html, text);
      last = {
        ok: response.ok && !blocked.blocked && text.length > 20,
        url: response.url || url,
        status: response.status,
        html,
        text,
        blocked: blocked.blocked,
        blocked_reason: blocked.reason,
      };
      if (last.ok) return last;
      if (response.status === 429 || response.status === 403) return last;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') throw error;
      last = {
        ok: false,
        url,
        status: 0,
        html: '',
        text: '',
        blocked: false,
      };
    }
  }

  return last;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function extractNumberAfterLabel(
  text: string,
  labels: string[],
  options: { maxGap?: number; allowPercent?: boolean } = {}
): { value: number; label: string; raw: string } | null {
  const gap = options.maxGap ?? 18;
  for (const label of labels) {
    const escaped = escapeRegex(label);
    const regex = new RegExp(`(?:^|\\s)${escaped}(?:\\s|[:=]){0,${gap}}([-+]?\\d[\\d,.]*(?:\\.\\d+)?)\\s*${options.allowPercent ? '%?' : ''}`, 'i');
    const match = text.match(regex);
    if (!match) continue;
    const value = parseNumeric(match[1]);
    if (value !== null) return { value, label, raw: match[1] };
  }
  return null;
}


export function extractNumberBeforeLabel(
  text: string,
  labels: string[],
  options: { maxGap?: number } = {}
): { value: number; label: string; raw: string } | null {
  const gap = options.maxGap ?? 12;
  for (const label of labels) {
    const escaped = escapeRegex(label);
    const regex = new RegExp(`([-+]?\\d[\\d,.]*(?:\\.\\d+)?)\\s*(?:°|ms|%|/100)?(?:\\s|[:=]){0,${gap}}${escaped}(?:\\s|$)`, 'i');
    const match = text.match(regex);
    if (!match) continue;
    const value = parseNumeric(match[1]);
    if (value !== null) return { value, label, raw: match[1] };
  }
  return null;
}

export function extractNumberPattern(
  text: string,
  pattern: RegExp
): { value: number; raw: string } | null {
  const match = text.match(pattern);
  if (!match?.[1]) return null;
  const value = parseNumeric(match[1]);
  return value === null ? null : { value, raw: match[1] };
}

export function sectionBetween(text: string, starts: string[], ends: string[]): string {
  const lower = text.toLowerCase();
  let startIndex = -1;
  let startLength = 0;
  for (const start of starts) {
    const idx = lower.indexOf(start.toLowerCase());
    if (idx >= 0 && (startIndex < 0 || idx < startIndex)) {
      startIndex = idx;
      startLength = start.length;
    }
  }
  if (startIndex < 0) return '';

  let endIndex = text.length;
  for (const end of ends) {
    const idx = lower.indexOf(end.toLowerCase(), startIndex + startLength);
    if (idx >= 0 && idx < endIndex) endIndex = idx;
  }
  return text.slice(startIndex, endIndex).trim();
}

export function textContainsSteamId(text: string, steamId: string): boolean {
  return text.includes(steamId);
}
