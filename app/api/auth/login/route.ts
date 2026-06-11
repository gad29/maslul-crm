import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createSessionToken, sessionCookieOptions, SESSION_COOKIE } from '@/lib/auth';
import { verifyPassword, hashPassword } from '@/lib/passwords';
import { isRateLimited, recordFailedAttempt, clearAttempts, retryAfterMinutes } from '@/lib/rate-limit';

// Pre-computed hash so unknown emails take the same time as wrong passwords,
// preventing email enumeration through response timing.
let dummyHash: string | null = null;
async function getDummyHash() {
  if (!dummyHash) dummyHash = await hashPassword(crypto.randomUUID());
  return dummyHash;
}

function clientIp(request: NextRequest) {
  return request.headers.get('x-real-ip')
    || request.headers.get('x-forwarded-for')?.split(',')[0].trim()
    || 'unknown';
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { email?: string; password?: string };
    const email = (body.email || '').toLowerCase().trim().slice(0, 254);
    const password = (body.password || '').slice(0, 200);

    if (!email || !password) {
      return NextResponse.json({ success: false, error: 'נדרש אימייל וסיסמה' }, { status: 400 });
    }

    const rateKey = `${clientIp(request)}|${email}`;
    if (isRateLimited(rateKey)) {
      return NextResponse.json(
        { success: false, error: `יותר מדי ניסיונות התחברות. נסו שוב בעוד ${retryAfterMinutes(rateKey)} דקות` },
        { status: 429 },
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });

    const valid = user
      ? await verifyPassword(password, user.password)
      : (await verifyPassword(password, await getDummyHash()), false);

    if (!user || !user.isActive || !valid) {
      recordFailedAttempt(rateKey);
      return NextResponse.json({ success: false, error: 'אימייל או סיסמה שגויים' }, { status: 401 });
    }

    clearAttempts(rateKey);
    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    const response = NextResponse.json({
      success: true,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });

    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    return response;
  } catch {
    return NextResponse.json({ success: false, error: 'שגיאת שרת' }, { status: 500 });
  }
}
