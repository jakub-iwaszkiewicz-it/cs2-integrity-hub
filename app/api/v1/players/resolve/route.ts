import { ApiError, identityFailure } from '@/lib/engine/api-errors';
import { errorResponse, readJson } from '@/lib/api/http';
import { NextRequest, NextResponse } from 'next/server';
import { IdentityResolver } from '@/lib/engine/identity-resolver';

import { liveQueriesEnabled, validLookup } from '@/lib/engine/query-policy';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!liveQueriesEnabled()) return errorResponse(new ApiError('LIVE_DISABLED'));
  try {
    const body = await readJson(req);
    const input = body?.input;

    if (!validLookup(input)) {
      throw new ApiError('INVALID_INPUT');
    }

    const resolution = await IdentityResolver.resolve(input);
    if (!resolution.canonical_steam_id) throw identityFailure(resolution);
    return NextResponse.json({ success: true, resolution });
  } catch (err) {
    return errorResponse(err);
  }
}
