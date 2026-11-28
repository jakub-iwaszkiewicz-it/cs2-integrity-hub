import { ProfileRequestError } from './types';
import type { PlayerDataSource, ProfileRequestOptions } from './types';
import type { UnifiedPlayerProfile } from '../types/player';
import { getScenario } from '../sandbox/scenarios';
import { buildSandboxProfile } from '../sandbox/profile-builder';

export class SandboxDataSource implements PlayerDataSource {
  readonly mode = 'sandbox' as const;

  async getProfile(id: string, options: ProfileRequestOptions = {}): Promise<UnifiedPlayerProfile> {
    options.signal?.throwIfAborted();
    const scenario = getScenario(id);
    if (!scenario) throw new ProfileRequestError('Unknown synthetic scenario.', 'SANDBOX_NOT_FOUND');
    return buildSandboxProfile(scenario);
  }
}
