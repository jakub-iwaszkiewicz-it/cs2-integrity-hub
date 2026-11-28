import { ApiError } from '@/lib/engine/api-errors';
import { errorResponse } from '@/lib/api/http';
import { NextRequest, NextResponse } from 'next/server';
import { ProfileBuilder } from '@/lib/engine/profile-builder';

import { liveQueriesEnabled, validLookup } from '@/lib/engine/query-policy';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ steam_id: string }> }
) {
  if (!liveQueriesEnabled()) return errorResponse(new ApiError('LIVE_DISABLED'));
  try {
    const { steam_id } = await params;
    if (!validLookup(steam_id)) {
      throw new ApiError('INVALID_INPUT');
    }

    const profile = await ProfileBuilder.buildProfile(steam_id, false);
    return NextResponse.json({ success: true, profile });
  } catch (err) {
    return errorResponse(err);
  }
}
