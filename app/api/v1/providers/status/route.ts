import { ApiError } from '@/lib/engine/api-errors';
import { errorResponse } from '@/lib/api/http';
import { NextResponse } from 'next/server';
import { ProviderRegistry } from '@/lib/engine/providers/registry';

import { liveQueriesEnabled } from '@/lib/engine/query-policy';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!liveQueriesEnabled()) return errorResponse(new ApiError('LIVE_DISABLED'));
  try {
    const registry = ProviderRegistry.getInstance();
    const statuses = await registry.getHealthChecks();
    const configuredCount = statuses.filter((status) => status.is_configured).length;
    const transportVerifiedCount = statuses.filter((status) => status.transport_status === 'CONNECTED').length;

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      configured_providers: configuredCount,
      transport_verified_providers: transportVerifiedCount,
      total_providers: statuses.length,
      note: 'Global health reports configuration state. Player-specific requests verify real transport and data availability.',
      statuses,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
