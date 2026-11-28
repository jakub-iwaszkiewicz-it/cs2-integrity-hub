import { NextRequest, NextResponse } from 'next/server';
import { ProfileBuilder } from '@/lib/engine/profile-builder';

import { liveQueriesEnabled, validLookup, LIVE_DISABLED } from '@/lib/engine/query-policy';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ steam_id: string }> }
) {
  if (!liveQueriesEnabled()) return NextResponse.json({ error: LIVE_DISABLED }, { status: 503 });
  try {
    const { steam_id } = await params;
    if (!validLookup(steam_id)) {
      return NextResponse.json({ error: 'Steam ID is required' }, { status: 400 });
    }

    // Force refresh bypasses cache and re-queries live providers
    const profile = await ProfileBuilder.buildProfile(steam_id, true);
    return NextResponse.json({ success: true, profile, refreshed_at: new Date().toISOString() });
  } catch (err) {
    return NextResponse.json(
      { error: 'Failed to refresh player data' },
      { status: 500 }
    );
  }
}
