const SESSION_COOKIE = 'maslul-crm.session';
const SESSION_DAYS = 7;
const encoder = new TextEncoder();

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error('SESSION_SECRET is not set');
  return secret;
}

function base64url(input: string) {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function decodeBase64url(input: string) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

async function signPayload(encodedPayload: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(getSessionSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(encodedPayload));
  return Buffer.from(signature).toString('base64url');
}

function constantTimeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i += 1) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}

export type SessionPayload = {
  scope: 'maslul';
  userId: string;
  email: string;
  role: 'ADMIN' | 'WORKER';
  name: string;
  expiresAt: string;
};

export async function createSessionToken(payload: Pick<SessionPayload, 'userId' | 'email' | 'role' | 'name'>) {
  const full: SessionPayload = {
    scope: 'maslul',
    ...payload,
    expiresAt: new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString(),
  };
  const encodedPayload = base64url(JSON.stringify(full));
  const signature = await signPayload(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export async function parseSessionToken(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token) return null;
  const [encodedPayload, signature] = token.split('.');
  if (!encodedPayload || !signature) return null;
  const expectedSignature = await signPayload(encodedPayload);
  if (!constantTimeEqual(signature, expectedSignature)) return null;
  try {
    const raw = JSON.parse(decodeBase64url(encodedPayload)) as SessionPayload;
    if (raw.scope !== 'maslul' || !raw.userId || !raw.email || !raw.expiresAt) return null;
    if (new Date(raw.expiresAt).getTime() < Date.now()) return null;
    return raw;
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  };
}

export { SESSION_COOKIE };
