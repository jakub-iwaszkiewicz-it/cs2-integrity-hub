import { NextRequest, NextResponse } from 'next/server';
import { ProfileBuilder } from '@/lib/engine/profile-builder';

import { liveQueriesEnabled, validLookup, LIVE_DISABLED } from '@/lib/engine/query-policy';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!liveQueriesEnabled()) return NextResponse.json({ error: LIVE_DISABLED }, { status: 503 });
  try {
    const body = await req.json();
    const { playerA_id, playerB_id } = body ?? {};

    if (!validLookup(playerA_id) || !validLookup(playerB_id)) {
      return NextResponse.json(
        { error: 'Both playerA_id and playerB_id are required' },
        { status: 400 }
      );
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
    return NextResponse.json(
      { error: 'Failed to compare players' },
      { status: 500 }
    );
  }
}
