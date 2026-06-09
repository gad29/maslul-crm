import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireAdmin, isErrorResponse, jsonOk, jsonError } from '@/lib/api-helpers';
import { vehicleTypeFromUI, paymentStatusFromUI, receiptStatusFromUI, jobToUI } from '@/lib/enum-maps';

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
    if (body.date !== undefined) data.date = body.date;
    if (body.time !== undefined) data.time = body.time;
    if (body.workType !== undefined) data.workType = body.workType;
    if (body.driver !== undefined) data.driver = body.driver;
    if (body.client !== undefined) data.client = body.client;
    if (body.company !== undefined) data.company = body.company;
    if (body.from !== undefined) data.from = body.from;
    if (body.to !== undefined) data.to = body.to;
    if (body.region !== undefined) data.region = body.region;
    if (body.price !== undefined) data.price = Number(body.price) || 0;
    if (body.notes !== undefined) data.notes = body.notes;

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
