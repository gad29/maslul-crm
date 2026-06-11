import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, isErrorResponse, jsonOk, jsonError } from '@/lib/api-helpers';
import { hashPassword } from '@/lib/passwords';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, context: Ctx) {
  const result = await requireAdmin(request);
  if (isErrorResponse(result)) return result;
  const { id } = await context.params;

  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) return jsonError('המשתמש לא נמצא', 404);

  try {
    const body = await request.json() as { password?: string };
    if (!body.password || body.password.length < 6 || body.password.length > 200) {
      return jsonError('הסיסמה חייבת להכיל לפחות 6 תווים', 400);
    }

    const hashed = await hashPassword(body.password);
    await prisma.user.update({ where: { id }, data: { password: hashed } });
    return jsonOk({});
  } catch {
    return jsonError('שגיאה באיפוס הסיסמה', 500);
  }
}
