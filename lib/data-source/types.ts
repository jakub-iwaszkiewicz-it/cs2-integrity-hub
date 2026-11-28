import type { UnifiedPlayerProfile } from '../types/player';

export interface ProfileRequestOptions {
  refresh?: boolean;
  signal?: AbortSignal;
}

export interface PlayerDataSource {
  readonly mode: 'sandbox' | 'live';
  getProfile(id: string, options?: ProfileRequestOptions): Promise<UnifiedPlayerProfile>;
}

export class ProfileRequestError extends Error {
  constructor(message: string, public readonly code: string, public readonly retryable = false) {
    super(message);
    this.name = 'ProfileRequestError';
  }
}
