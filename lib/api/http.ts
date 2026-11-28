import { NextResponse } from 'next/server';
import { ApiError, apiFailure } from '../engine/api-errors';

export function errorResponse(error: unknown) {
  const { status, body } = apiFailure(error);
  return NextResponse.json(body, { status });
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try { body = await req.json(); } catch { throw new ApiError('INVALID_JSON'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError('INVALID_INPUT');
  return body as Record<string, unknown>;
}
