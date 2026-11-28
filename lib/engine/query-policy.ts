// Explicit opt-in for local, authorized provider research only.
export function liveQueriesEnabled(): boolean {
  return process.env.LIVE_PROVIDER_QUERIES === 'true';
}
export function validLookup(input: unknown): input is string {
  return typeof input === 'string' && input.trim().length > 0 && input.length <= 256 && !/[\u0000-\u001f\u007f]/.test(input);
}
export const LIVE_DISABLED = 'Live provider queries are disabled. See the README for local configuration and provider review requirements.';
