import type { IdentityResolution } from '@/lib/types/player';

const ERRORS = {
  INVALID_INPUT: [400, 'Invalid lookup input.', false],
  INVALID_JSON: [400, 'Request body must be valid JSON.', false],
  PLAYER_NOT_FOUND: [404, 'Player identity was not found by the provider.', false],
  IDENTITY_UNRESOLVED: [422, 'Player identity could not be resolved. Try a canonical SteamID64.', false],
  LIVE_DISABLED: [503, 'Live provider queries are disabled. See README for local configuration.', false],
  PROVIDER_UNAVAILABLE: [503, 'Identity provider is unavailable or not configured.', true],
  PROVIDER_RATE_LIMITED: [429, 'Identity provider rate limit reached.', true],
  PROVIDER_TIMEOUT: [504, 'Identity provider request timed out.', true],
  DEMO_UNAVAILABLE: [501, 'Demo analysis requires a dedicated local worker.', false],
  INTERNAL_ERROR: [500, 'Unexpected internal error.', false],
} as const;

export type ApiErrorCode = keyof typeof ERRORS;
export class ApiError extends Error {
  constructor(public readonly code: ApiErrorCode) { super(ERRORS[code][1]); this.name = 'ApiError'; }
}

export function apiFailure(error: unknown) {
  const code = error instanceof ApiError ? error.code : 'INTERNAL_ERROR';
  const [status, message, retryable] = ERRORS[code];
  return { status, body: { success: false as const, error: message, code, retryable } };
}

export function identityFailure(resolution: Pick<IdentityResolution, 'resolution_method'>): ApiError {
  const method = resolution.resolution_method;
  if (method === 'LIVE_QUERIES_DISABLED') return new ApiError('LIVE_DISABLED');
  if (method.startsWith('INVALID_') || method === 'UNRECOGNIZED_INPUT') return new ApiError('INVALID_INPUT');
  if (method.endsWith('_HTTP_404')) return new ApiError('PLAYER_NOT_FOUND');
  if (method.endsWith('_HTTP_429')) return new ApiError('PROVIDER_RATE_LIMITED');
  if (method.endsWith('_TIMEOUT')) return new ApiError('PROVIDER_TIMEOUT');
  if (method.includes('API_KEY_REQUIRED') || method.endsWith('_ERROR') || /_HTTP_(?:401|403|5\d\d)$/.test(method)) return new ApiError('PROVIDER_UNAVAILABLE');
  return new ApiError('IDENTITY_UNRESOLVED');
}
