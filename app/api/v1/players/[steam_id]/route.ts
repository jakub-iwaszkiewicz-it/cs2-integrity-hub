import { NextRequest, NextResponse } from 'next/server';
import { ProfileBuilder } from '@/lib/engine/profile-builder';

import { liveQueriesEnabled, validLookup, LIVE_DISABLED } from '@/lib/engine/query-policy';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ steam_id: string }> }
) {
  if (!liveQueriesEnabled()) return NextResponse.json({ error: LIVE_DISABLED }, { status: 503 });
  try {
    const { steam_id } = await params;
    if (!validLookup(steam_id)) {
      return NextResponse.json({ error: 'Steam ID is required' }, { status: 400 });
    }

    const profile = await ProfileBuilder.buildProfile(steam_id, false);
    return NextResponse.json({ success: true, profile });
  } catch (err) {
    return NextResponse.json(
      { error: 'Failed to retrieve player profile' },
      { status: 500 }
    );
  }
}
