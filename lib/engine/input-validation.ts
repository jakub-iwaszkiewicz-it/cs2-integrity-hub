// Strict parsing of numeric provider fields. Unit conversion remains explicit.
export function parseStrictNumeric(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string') return null;
  const text = value.trim().replace(/%$/, '').trim();
  const valid = /^[+-]?(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/;
  if (!valid.test(text)) return null;
  const parsed = Number(text.replace(/,/g, ''));
  return Number.isFinite(parsed) ? parsed : null;
}

// Public individual Steam accounts use a 32-bit account number.
const STEAM_BASE = BigInt('76561197960265728');
const MAX_ACCOUNT_ID = BigInt('4294967295');
export function steamAccountTo64(accountId: bigint): string | null {
  return accountId > BigInt('0') && accountId <= MAX_ACCOUNT_ID
    ? (STEAM_BASE + accountId).toString()
    : null;
}
export function isIndividualSteam64(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{17}$/.test(value)) return false;
  const id = BigInt(value);
  return id > STEAM_BASE && id <= STEAM_BASE + MAX_ACCOUNT_ID;
}
