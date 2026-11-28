import { NextResponse } from 'next/server';
import { DemoParserService } from '@/lib/engine/demo-parser';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(
    {
      success: false,
      status: DemoParserService.IMPLEMENTATION_STATUS,
      error: DemoParserService.getCapabilityMessage(),
    },
    { status: 501 }
  );
}
