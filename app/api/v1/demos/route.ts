import { NextResponse } from 'next/server';
import { ApiError, apiFailure } from '@/lib/engine/api-errors';
import { DemoParserService } from '@/lib/engine/demo-parser';

export const dynamic = 'force-dynamic';

export async function POST() {
  return NextResponse.json(
    {
      ...apiFailure(new ApiError('DEMO_UNAVAILABLE')).body,
      status: DemoParserService.IMPLEMENTATION_STATUS,
      error: DemoParserService.getCapabilityMessage(),
    },
    { status: 501 }
  );
}
