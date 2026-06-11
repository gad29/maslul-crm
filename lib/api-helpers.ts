import { NextRequest, NextResponse } from 'next/server';
import { parseSessionToken, SESSION_COOKIE, type SessionPayload } from './auth';
import { prisma } from './prisma';

export function jsonOk(data: Record<string, unknown> = {}) {
  return NextResponse.json({ success: true, ...data });
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status });
}

export async function getAuthFromRequest(request: NextRequest): Promise<SessionPayload | null> {
  return parseSessionToken(request.cookies.get(SESSION_COOKIE)?.value);
}

// Re-validates the session against the database so that deactivating a user
// or changing their role takes effect immediately, not when the cookie expires.
export async function requireAuth(request: NextRequest): Promise<SessionPayload | NextResponse> {
  const session = await getAuthFromRequest(request);
  if (!session) return jsonError('נדרשת התחברות', 401);

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { isActive: true, role: true, name: true, email: true },
  });
  if (!user || !user.isActive) return jsonError('החשבון אינו פעיל', 401);

  return { ...session, role: user.role, name: user.name, email: user.email };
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
