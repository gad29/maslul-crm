import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, isErrorResponse, jsonOk, jsonError } from '@/lib/api-helpers';
import { EMAIL_RE, str } from '@/lib/validate';
import { Role } from '@prisma/client';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Ctx) {
  const result = await requireAdmin(request);
  if (isErrorResponse(result)) return result;
  const { id } = await context.params;

  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true, createdAt: true },
  });

  if (!user) return jsonError('המשתמש לא נמצא', 404);
  return jsonOk({ user });
}

export async function PUT(request: NextRequest, context: Ctx) {
  const result = await requireAdmin(request);
  if (isErrorResponse(result)) return result;
  const admin = result;
  const { id } = await context.params;

  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) return jsonError('המשתמש לא נמצא', 404);

  try {
    const body = await request.json() as { name?: string; email?: string; role?: string; isActive?: boolean };

    if (id === admin.userId && body.isActive === false) {
      return jsonError('לא ניתן להשבית את עצמך', 400);
    }
    if (id === admin.userId && body.role === 'WORKER') {
      return jsonError('לא ניתן להוריד את ההרשאה של עצמך', 400);
    }

    const data: Record<string, unknown> = {};
    if (body.name?.trim()) data.name = str(body.name, 100);
    if (body.email?.trim()) {
      const emailLower = body.email.toLowerCase().trim();
      if (!EMAIL_RE.test(emailLower)) return jsonError('כתובת אימייל לא תקינה', 400);
      if (emailLower !== existing.email) {
        const dup = await prisma.user.findUnique({ where: { email: emailLower } });
        if (dup) return jsonError('אימייל כבר קיים במערכת', 409);
        data.email = emailLower;
      }
    }
    if (body.role !== undefined) data.role = body.role === 'ADMIN' ? Role.ADMIN : Role.WORKER;
    if (body.isActive !== undefined) data.isActive = body.isActive;

    const user = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true, createdAt: true },
    });

    return jsonOk({ user });
  } catch {
    return jsonError('שגיאה בעדכון המשתמש', 500);
  }
}

export async function DELETE(request: NextRequest, context: Ctx) {
  const result = await requireAdmin(request);
  if (isErrorResponse(result)) return result;
  const admin = result;
  const { id } = await context.params;

  if (id === admin.userId) return jsonError('לא ניתן להשבית את עצמך', 400);

  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) return jsonError('המשתמש לא נמצא', 404);

  await prisma.user.update({ where: { id }, data: { isActive: false } });
  return jsonOk({});
}
