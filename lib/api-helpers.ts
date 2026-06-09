import { NextRequest, NextResponse } from 'next/server';
import { parseSessionToken, SESSION_COOKIE, type SessionPayload } from './auth';

export function jsonOk(data: Record<string, unknown> = {}) {
  return NextResponse.json({ success: true, ...data });
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status });
}

export async function getAuthFromRequest(request: NextRequest): Promise<SessionPayload | null> {
  return parseSessionToken(request.cookies.get(SESSION_COOKIE)?.value);
}

export async function requireAuth(request: NextRequest): Promise<SessionPayload | NextResponse> {
  const user = await getAuthFromRequest(request);
  if (!user) return jsonError('נדרשת התחברות', 401);
  return user;
}

export async function requireAdmin(request: NextRequest): Promise<SessionPayload | NextResponse> {
  const result = await requireAuth(request);
  if (result instanceof NextResponse) return result;
  if (result.role !== 'ADMIN') return jsonError('נדרשת הרשאת מנהל', 403);
  return result;
}

export function isErrorResponse(result: SessionPayload | NextResponse): result is NextResponse {
  return result instanceof NextResponse;
}
