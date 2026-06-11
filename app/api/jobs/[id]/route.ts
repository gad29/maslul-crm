import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireAdmin, isErrorResponse, jsonOk, jsonError } from '@/lib/api-helpers';
import { vehicleTypeFromUI, paymentStatusFromUI, receiptStatusFromUI, jobToUI } from '@/lib/enum-maps';
import { str, clampPrice, DATE_RE, TIME_RE } from '@/lib/validate';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Ctx) {
  const result = await requireAuth(request);
  if (isErrorResponse(result)) return result;
  const user = result;
  const { id } = await context.params;

  const job = await prisma.job.findUnique({
    where: { id },
    include: { takenBy: { select: { id: true, name: true } } },
  });

  if (!job) return jsonError('הנסיעה לא נמצאה', 404);
  if (user.role === 'WORKER' && job.takenById !== user.userId) return jsonError('אין הרשאה', 403);

  return jsonOk({ job: jobToUI(job) });
}

export async function PUT(request: NextRequest, context: Ctx) {
  const result = await requireAuth(request);
  if (isErrorResponse(result)) return result;
  const user = result;
  const { id } = await context.params;

  const existing = await prisma.job.findUnique({ where: { id } });
  if (!existing) return jsonError('הנסיעה לא נמצאה', 404);
  if (user.role === 'WORKER' && existing.takenById !== user.userId) return jsonError('אין הרשאה', 403);

  try {
    const body = await request.json();

    const data: Record<string, unknown> = {};
    if (body.date !== undefined) {
      if (!DATE_RE.test(body.date)) return jsonError('תאריך לא תקין', 400);
      data.date = body.date;
    }
    if (body.time !== undefined) {
      if (!TIME_RE.test(body.time)) return jsonError('שעה לא תקינה', 400);
      data.time = body.time;
    }
    if (body.workType !== undefined) data.workType = str(body.workType, 200);
    if (body.driver !== undefined) data.driver = str(body.driver, 200);
    if (body.client !== undefined) data.client = str(body.client, 200);
    if (body.company !== undefined) data.company = str(body.company, 200);
    if (body.from !== undefined) data.from = str(body.from, 300);
    if (body.to !== undefined) data.to = str(body.to, 300);
    if (body.region !== undefined) data.region = str(body.region, 100);
    if (body.price !== undefined) data.price = clampPrice(body.price);
    if (body.notes !== undefined) data.notes = str(body.notes, 2000);

    if (body.vehicleType !== undefined) {
      const mapped = vehicleTypeFromUI[body.vehicleType];
      if (mapped) data.vehicleType = mapped;
    }
    if (body.paymentStatus !== undefined) {
      const mapped = paymentStatusFromUI[body.paymentStatus];
      if (mapped) data.paymentStatus = mapped;
    }
    if (body.receiptStatus !== undefined) {
      const mapped = receiptStatusFromUI[body.receiptStatus];
      if (mapped) data.receiptStatus = mapped;
    }

    if (user.role === 'ADMIN' && body.takenById !== undefined) {
      data.takenById = body.takenById || null;
    }

    const job = await prisma.job.update({
      where: { id },
      data,
      include: { takenBy: { select: { id: true, name: true } } },
    });

    return jsonOk({ job: jobToUI(job) });
  } catch {
    return jsonError('שגיאה בעדכון הנסיעה', 500);
  }
}

export async function DELETE(request: NextRequest, context: Ctx) {
  const result = await requireAdmin(request);
  if (isErrorResponse(result)) return result;
  const { id } = await context.params;

  const existing = await prisma.job.findUnique({ where: { id } });
  if (!existing) return jsonError('הנסיעה לא נמצאה', 404);

  await prisma.job.delete({ where: { id } });
  return jsonOk({});
}
