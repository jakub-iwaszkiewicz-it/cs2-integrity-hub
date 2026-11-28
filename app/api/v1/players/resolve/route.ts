import { NextRequest, NextResponse } from 'next/server';
import { IdentityResolver } from '@/lib/engine/identity-resolver';

import { liveQueriesEnabled, validLookup, LIVE_DISABLED } from '@/lib/engine/query-policy';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!liveQueriesEnabled()) return NextResponse.json({ error: LIVE_DISABLED }, { status: 503 });
  try {
    const body = await req.json();
    const input = body?.input;

    if (!validLookup(input)) {
      return NextResponse.json({ error: 'Input query is required' }, { status: 400 });
    }

    const resolution = await IdentityResolver.resolve(input);
    return NextResponse.json({ success: true, resolution });
  } catch (err) {
    return NextResponse.json(
      { error: 'Identity resolution error' },
      { status: 500 }
    );
  }
}
