import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, isErrorResponse, jsonOk, jsonError } from '@/lib/api-helpers';
import { hashPassword } from '@/lib/passwords';
import { EMAIL_RE, str } from '@/lib/validate';
import { Role } from '@prisma/client';

export async function GET(request: NextRequest) {
  const result = await requireAdmin(request);
  if (isErrorResponse(result)) return result;

  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true, createdAt: true },
    orderBy: { name: 'asc' },
  });

  return jsonOk({ users });
}

export async function POST(request: NextRequest) {
  const result = await requireAdmin(request);
  if (isErrorResponse(result)) return result;

  try {
    const body = await request.json() as { name?: string; email?: string; password?: string; role?: string };

    if (!body.name?.trim() || !body.email?.trim() || !body.password) {
      return jsonError('נדרש שם, אימייל וסיסמה', 400);
    }

    if (body.password.length < 6 || body.password.length > 200) {
      return jsonError('הסיסמה חייבת להכיל לפחות 6 תווים', 400);
    }

    const email = body.email.toLowerCase().trim();
    if (!EMAIL_RE.test(email)) {
      return jsonError('כתובת אימייל לא תקינה', 400);
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return jsonError('אימייל כבר קיים במערכת', 409);

    const role = body.role === 'ADMIN' ? Role.ADMIN : Role.WORKER;
    const hashed = await hashPassword(body.password);

    const user = await prisma.user.create({
      data: {
        name: str(body.name, 100),
        email,
        password: hashed,
        role,
      },
      select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
    });

    return jsonOk({ user });
  } catch {
    return jsonError('שגיאה ביצירת המשתמש', 500);
  }
}
