export function parseNumeric(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return null;
  const cleaned = value.trim().replace(/,/g, '').replace(/%/g, '');
  if (!cleaned) return null;
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function pickNumeric(
  source: Record<string, unknown> | null | undefined,
  aliases: string[]
): { value: number; key: string } | null {
  if (!source) return null;
  const entries = Object.entries(source);
  const normalizedAliases = aliases.map(normalizeKey);

  for (const [key, raw] of entries) {
    const normalizedKey = normalizeKey(key);
    const exactIndex = normalizedAliases.indexOf(normalizedKey);
    if (exactIndex >= 0) {
      const value = parseNumeric(raw);
      if (value !== null) return { value, key };
    }
  }

  for (const [key, raw] of entries) {
    const normalizedKey = normalizeKey(key);
    if (normalizedAliases.some((alias) => normalizedKey.includes(alias))) {
      const value = parseNumeric(raw);
      if (value !== null) return { value, key };
    }
  }

  return null;
}

export function average(values: number[]): number | null {
  const finite = values.filter(Number.isFinite);
  if (!finite.length) return null;
  return finite.reduce((sum, value) => sum + value, 0) / finite.length;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function normalizePercent(value: number): number {
  if (value >= 0 && value <= 1) return value * 100;
  return value;
}

export function normalizeReactionTimeMs(value: number): number {
  // Leetify historically exposes this metric in seconds in some schemas and ms in others.
  // This conversion is deliberately conservative and keeps already-plausible ms values unchanged.
  if (value > 0 && value < 10) return value * 1000;
  return value;
}

export function flattenPrimitiveFields(
  value: unknown,
  prefix = '',
  target: Record<string, unknown> = {},
  maxDepth = 3,
  depth = 0
): Record<string, unknown> {
  if (depth > maxDepth || value === null || value === undefined) return target;

  if (Array.isArray(value)) {
    target[prefix || 'array_length'] = value.length;
    return target;
  }

  if (typeof value !== 'object') {
    if (prefix) target[prefix] = value;
    return target;
  }

  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    const next = prefix ? `${prefix}.${key}` : key;
    if (child === null || child === undefined) {
      target[next] = child;
    } else if (['string', 'number', 'boolean'].includes(typeof child)) {
      target[next] = child;
    } else if (Array.isArray(child)) {
      target[`${next}.length`] = child.length;
    } else {
      flattenPrimitiveFields(child, next, target, maxDepth, depth + 1);
    }
  }

  return target;
}

export function uniqueStrings(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean))).sort();
}

export async function safeJson(response: Response): Promise<Record<string, any> | any[] | null> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}
