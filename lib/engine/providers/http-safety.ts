// Server-side outbound request policy. Fixed HTTPS destinations; no redirects.
const ALLOWED_HOSTS = new Set([
  'api.steampowered.com', 'steamcommunity.com', 'open.faceit.com',
  'api-public.cs-prod.leetify.com', 'csstats.gg', 'csst.at', 'csrep.gg',
  'api.steamsets.com', 'reported.gg', 'www.reported.gg', 'profile-peek.com',
  'cs.ninja', 'cscheck.in', 'cswat.ch', 'zerostrike.lol', 'smurfscanner.com',
]);
export const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;

export function validateProviderUrl(input: string): URL {
  const url = new URL(input);
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !ALLOWED_HOSTS.has(url.hostname)) throw new Error('Provider destination blocked.');
  return url;
}

export async function readBoundedBody(response: Response, maxBytes = MAX_RESPONSE_BYTES): Promise<Uint8Array<ArrayBuffer>> {
  const length = response.headers.get('content-length');
  if (length !== null && Number(length) > maxBytes) {
    void response.body?.cancel().catch(() => {});
    throw new Error('Provider response too large.');
  }
  if (!response.body) return new Uint8Array(0);
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        void reader.cancel().catch(() => {});
        throw new Error('Provider response too large.');
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.byteLength; }
  return result;
}

export async function withDeadline<T>(operation: (signal: AbortSignal) => Promise<T>, timeoutMs: number, parent?: AbortSignal | null): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let abortListener: (() => void) | undefined;
  try {
    const deadline = new Promise<never>((_, reject) => {
      abortListener = () => { controller.abort(); reject(new DOMException('Provider request aborted.', 'AbortError')); };
      if (parent?.aborted) abortListener();
      else parent?.addEventListener('abort', abortListener, { once: true });
      timer = setTimeout(abortListener, timeoutMs);
    });
    return await Promise.race([deadline, Promise.resolve().then(() => {
      if (controller.signal.aborted) throw new DOMException('Provider request aborted.', 'AbortError');
      return operation(controller.signal);
    })]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    if (abortListener) parent?.removeEventListener('abort', abortListener);
  }
}

export async function safeProviderFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const url = validateProviderUrl(input);
  return withDeadline(async signal => {
    const response = await fetch(url.toString(), { ...init, signal, redirect: 'manual', cache: 'no-store' });
    if (response.status >= 300 && response.status < 400) {
      void response.body?.cancel().catch(() => {});
      throw new Error('Provider redirect blocked.');
    }
    const bytes = await readBoundedBody(response);
    const headers = new Headers(response.headers);
    headers.delete('content-encoding');
    headers.delete('content-length');
    return new Response(response.status === 204 || response.status === 205 ? null : bytes, {
      status: response.status, statusText: response.statusText, headers
    });
  }, 10000, init.signal);
}

// Diagnostic payloads are untrusted. Suppress credential-like keys and strings.
export function redactDiagnostics(value: unknown, depth = 0): unknown {
  if (depth > 6) return '[TRUNCATED]';
  if (typeof value === 'string') {
    let safe = value.slice(0, 2048);
    for (const [key, secret] of Object.entries(process.env)) {
      if (/(?:KEY|TOKEN|SECRET|PASSWORD)/i.test(key) && secret && secret.length >= 4) {
        safe = safe.split(secret).join('[REDACTED]').split(encodeURIComponent(secret)).join('[REDACTED]');
      }
    }
    return safe.replace(/(bearer\s+)[^\s]+/gi, '$1[REDACTED]').replace(/([?&](?:key|api_key|token|secret|password|access_token)=)[^&\s]*/gi, '$1[REDACTED]');
  }
  if (Array.isArray(value)) return value.slice(0, 100).map(item => redactDiagnostics(item, depth+1));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).slice(0, 1000).map(([key, item]) => [
    key, /(?:api.?key|authorization|cookie|token|secret|password|credential)/i.test(key) ? '[REDACTED]' : redactDiagnostics(item, depth+1)
  ]));
  return value;
}
