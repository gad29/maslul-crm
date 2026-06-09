import { cookies } from 'next/headers';
import type { NextRequest } from 'next/server';
import { parseSessionToken, SESSION_COOKIE, type SessionPayload } from './auth';

export async function getCurrentUser(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  return parseSessionToken(cookieStore.get(SESSION_COOKIE)?.value);
}

export async function getSessionFromRequest(request: NextRequest): Promise<SessionPayload | null> {
  return parseSessionToken(request.cookies.get(SESSION_COOKIE)?.value);
}
