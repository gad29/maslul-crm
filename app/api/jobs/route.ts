import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, isErrorResponse, jsonOk, jsonError } from '@/lib/api-helpers';
import { vehicleTypeFromUI, paymentStatusFromUI, receiptStatusFromUI, jobToUI } from '@/lib/enum-maps';
import { str, clampPrice, DATE_RE, TIME_RE } from '@/lib/validate';
import type { Prisma } from '@prisma/client';

export async function GET(request: NextRequest) {
  const result = await requireAuth(request);
  if (isErrorResponse(result)) return result;
  const user = result;

  const params = request.nextUrl.searchParams;
  const where: Prisma.JobWhereInput = {};

  if (user.role === 'WORKER') {
    where.takenById = user.userId;
  }

  if (params.get('date')) where.date = params.get('date')!;
  if (params.get('company')) where.company = params.get('company')!;
  if (params.get('driver')) where.driver = params.get('driver')!;
  if (params.get('region')) where.region = params.get('region')!;

  if (params.get('vehicleType')) {
    const mapped = vehicleTypeFromUI[params.get('vehicleType')!];
    if (mapped) where.vehicleType = mapped;
  }

  if (params.get('month')) where.date = { ...(where.date as object || {}), startsWith: params.get('month')! };
  if (params.get('year')) {
    const yearPrefix = params.get('year')!;
    if (typeof where.date === 'object') {
      where.date = { ...where.date, startsWith: yearPrefix };
    } else if (!where.date) {
      where.date = { startsWith: yearPrefix };
    }
  }

  if (params.get('q')) {
    const q = params.get('q')!;
    where.OR = [
      { client: { contains: q, mode: 'insensitive' } },
      { company: { contains: q, mode: 'insensitive' } },
      { from: { contains: q, mode: 'insensitive' } },
      { to: { contains: q, mode: 'insensitive' } },
      { driver: { contains: q, mode: 'insensitive' } },
      { region: { contains: q, mode: 'insensitive' } },
      { notes: { contains: q, mode: 'insensitive' } },
      { workType: { contains: q, mode: 'insensitive' } },
    ];
  }

  const jobs = await prisma.job.findMany({
    where,
    include: { takenBy: { select: { id: true, name: true } } },
    orderBy: [{ date: 'desc' }, { time: 'desc' }],
  });

  return jsonOk({ jobs: jobs.map(jobToUI) });
}

export async function POST(request: NextRequest) {
  const result = await requireAuth(request);
  if (isErrorResponse(result)) return result;
  const user = result;

  try {
    const body = await request.json();

    if (!body.date || !body.time || !body.from?.trim() || !body.to?.trim()) {
      return jsonError('יש למלא תאריך, שעה, מקום איסוף ויעד הורדה', 400);
    }

    if (!DATE_RE.test(body.date) || !TIME_RE.test(body.time)) {
      return jsonError('תאריך או שעה לא תקינים', 400);
    }

    const vehicleType = vehicleTypeFromUI[body.vehicleType || '5-seater'];
    const paymentStatus = paymentStatusFromUI[body.paymentStatus || 'unpaid'];
    const receiptStatus = receiptStatusFromUI[body.receiptStatus || 'not sent'];

    if (!vehicleType || !paymentStatus || !receiptStatus) {
      return jsonError('ערכי סטטוס לא תקינים', 400);
    }

    let takenById = user.userId;
    if (user.role === 'ADMIN' && body.takenById) {
      takenById = body.takenById;
    }

    const job = await prisma.job.create({
      data: {
        date: body.date,
        time: body.time,
        vehicleType,
        workType: str(body.workType, 200),
        driver: str(body.driver, 200),
        client: str(body.client, 200),
        company: str(body.company, 200),
        from: str(body.from, 300),
        to: str(body.to, 300),
        region: str(body.region, 100),
        price: clampPrice(body.price),
        paymentStatus,
        receiptStatus,
        notes: str(body.notes, 2000),
        takenById,
      },
      include: { takenBy: { select: { id: true, name: true } } },
    });

    return jsonOk({ job: jobToUI(job) });
  } catch {
    return jsonError('שגיאה בשמירת הנסיעה', 500);
  }
}
