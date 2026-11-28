import type { UnifiedPlayerProfile } from '../types/player';
import { ProfileRequestError } from './types';
import type { PlayerDataSource, ProfileRequestOptions } from './types';

// Local research UI only. Never import this module in the public sandbox.
export class LiveDataSource implements PlayerDataSource {
  readonly mode = 'live' as const;
  constructor(private readonly request: typeof fetch = fetch) {}

  async getProfile(id: string, options: ProfileRequestOptions = {}): Promise<UnifiedPlayerProfile> {
    const query = id.trim();
    if (!query || query.length > 256 || /[\u0000-\u001f\u007f]/.test(id) || query.toLowerCase().startsWith('sandbox:')) {
      throw new ProfileRequestError('Invalid live lookup input.', 'INVALID_INPUT');
    }
    const url = '/api/v1/players/' + encodeURIComponent(query) + (options.refresh ? '/refresh' : '');
    const response = await this.request(url, {
      method: options.refresh ? 'POST' : 'GET',
      signal: options.signal,
      cache: 'no-store',
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || data?.success !== true) {
      throw new ProfileRequestError(
        typeof data?.error === 'string' ? data.error : 'Failed to retrieve unified player profile.',
        typeof data?.code === 'string' ? data.code : 'REQUEST_FAILED',
        data?.retryable === true
      );
    }
    const profile = data.profile as UnifiedPlayerProfile | undefined;
    if (!profile || typeof profile.steam_id !== 'string' || typeof profile.nickname !== 'string' || profile.is_demo_mode !== false) {
      throw new ProfileRequestError('Invalid live profile response.', 'INVALID_RESPONSE');
    }
    return profile;
  }
}
