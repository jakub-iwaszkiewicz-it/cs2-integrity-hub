import { ApiError } from '@/lib/engine/api-errors';
import { errorResponse, readJson } from '@/lib/api/http';
import { NextRequest, NextResponse } from 'next/server';
import { ProfileBuilder } from '@/lib/engine/profile-builder';

import { liveQueriesEnabled, validLookup } from '@/lib/engine/query-policy';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!liveQueriesEnabled()) return errorResponse(new ApiError('LIVE_DISABLED'));
  try {
    const body = await readJson(req);
    const { playerA_id, playerB_id } = body ?? {};

    if (!validLookup(playerA_id) || !validLookup(playerB_id)) {
      throw new ApiError('INVALID_INPUT');
    }

    const [profileA, profileB] = await Promise.all([
      ProfileBuilder.buildProfile(playerA_id),
      ProfileBuilder.buildProfile(playerB_id),
    ]);

    return NextResponse.json({
      success: true,
      comparison: {
        playerA: profileA,
        playerB: profileB,
        generated_at: new Date().toISOString(),
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
