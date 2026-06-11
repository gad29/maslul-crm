import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, isErrorResponse, jsonOk, jsonError } from '@/lib/api-helpers';
import { vehicleTypeFromUI, paymentStatusFromUI, receiptStatusFromUI } from '@/lib/enum-maps';
import { str, clampPrice, DATE_RE, TIME_RE } from '@/lib/validate';
import type { Prisma } from '@prisma/client';

const MAX_BATCH = 500;

export async function POST(request: NextRequest) {
  const result = await requireAuth(request);
  if (isErrorResponse(result)) return result;
  const user = result;

  try {
    const body = await request.json() as { jobs?: unknown[] };
    if (!Array.isArray(body.jobs) || body.jobs.length === 0) {
      return jsonError('לא התקבלו נסיעות לשמירה', 400);
    }
    if (body.jobs.length > MAX_BATCH) {
      return jsonError(`ניתן לשמור עד ${MAX_BATCH} נסיעות בבת אחת`, 400);
    }

    const errors: string[] = [];
    const rows: Prisma.JobCreateManyInput[] = [];

    body.jobs.forEach((raw, index) => {
      const job = raw as Record<string, unknown>;
      const rowNum = index + 1;

      const date = typeof job.date === 'string' ? job.date : '';
      const time = typeof job.time === 'string' ? job.time : '';
      const from = str(job.from, 300);
      const to = str(job.to, 300);

      if (!DATE_RE.test(date)) { errors.push(`שורה ${rowNum}: תאריך לא תקין (${date || 'ריק'})`); return; }
      if (!TIME_RE.test(time)) { errors.push(`שורה ${rowNum}: שעה לא תקינה (${time || 'ריק'})`); return; }
      if (!from || !to) { errors.push(`שורה ${rowNum}: חסר מקום איסוף או יעד`); return; }

      const vehicleType = vehicleTypeFromUI[(job.vehicleType as string) || '5-seater'];
      const paymentStatus = paymentStatusFromUI[(job.paymentStatus as string) || 'unpaid'];
      const receiptStatus = receiptStatusFromUI[(job.receiptStatus as string) || 'not sent'];
      if (!vehicleType || !paymentStatus || !receiptStatus) {
        errors.push(`שורה ${rowNum}: ערכי סטטוס לא תקינים`);
        return;
      }

      let takenById = user.userId;
      if (user.role === 'ADMIN' && typeof job.takenById === 'string' && job.takenById) {
        takenById = job.takenById;
      }

      rows.push({
        date, time, vehicleType, paymentStatus, receiptStatus, takenById,
        workType: str(job.workType, 200),
        driver: str(job.driver, 200),
        client: str(job.client, 200),
        company: str(job.company, 200),
        from, to,
        region: str(job.region, 100),
        price: clampPrice(job.price),
        notes: str(job.notes, 2000),
      });
    });

    if (errors.length > 0) {
      return jsonError(`נמצאו שגיאות, לא נשמר כלום:\n${errors.slice(0, 20).join('\n')}${errors.length > 20 ? `\n…ועוד ${errors.length - 20} שגיאות` : ''}`, 400);
    }

    // Verify takenById values exist to avoid FK errors mid-insert
    const takenByIds = Array.from(new Set(rows.map((r) => r.takenById).filter((id): id is string => !!id)));
    const validUsers = await prisma.user.findMany({ where: { id: { in: takenByIds } }, select: { id: true } });
    const validIds = new Set(validUsers.map((u) => u.id));
    for (const row of rows) {
      if (row.takenById && !validIds.has(row.takenById)) row.takenById = user.userId;
    }

    const created = await prisma.job.createMany({ data: rows });
    return jsonOk({ created: created.count });
  } catch {
    return jsonError('שגיאה בשמירת הנסיעות', 500);
  }
}
