import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, isErrorResponse } from '@/lib/api-helpers';
import { vehicleTypeToUI, paymentStatusToUI, receiptStatusToUI } from '@/lib/enum-maps';
import type { Prisma } from '@prisma/client';

const vehicleLabels: Record<string, string> = { '5-seater': 'רכב 5 מקומות', '7-seater': 'רכב 7 מקומות', van: 'ואן', truck: 'משאית' };
const paymentLabels: Record<string, string> = { unpaid: 'לא שולם', deposit: 'מקדמה', paid: 'שולם', invoice: 'חשבון לקוח' };
const receiptLabels: Record<string, string> = { 'not sent': 'לא נשלחה', sent: 'נשלחה', printed: 'הודפסה' };

function toCsvValue(value: unknown) {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS' }).format(value || 0);
}

export async function GET(request: NextRequest) {
  const result = await requireAuth(request);
  if (isErrorResponse(result)) return result;
  const user = result;

  const where: Prisma.JobWhereInput = {};
  if (user.role === 'WORKER') where.takenById = user.userId;

  const jobs = await prisma.job.findMany({
    where,
    include: { takenBy: { select: { name: true } } },
    orderBy: [{ date: 'desc' }, { time: 'desc' }],
  });

  const headers = ['מספר נסיעה', 'תאריך', 'שעה', 'שם לקוח', 'חברה', 'איסוף', 'יעד', 'נהג', 'נלקח ע״י', 'רכב', 'סוג עבודה', 'אזור', 'מחיר', 'סטטוס תשלום', 'סטטוס קבלה', 'הערות'];

  const rows = jobs.map((job) => {
    const vt = vehicleTypeToUI[job.vehicleType];
    const ps = paymentStatusToUI[job.paymentStatus];
    const rs = receiptStatusToUI[job.receiptStatus];
    return [
      job.id, job.date, job.time, job.client, job.company, job.from, job.to,
      job.driver, job.takenBy?.name || '', vehicleLabels[vt] || vt,
      job.workType, job.region, formatCurrency(Number(job.price)),
      paymentLabels[ps] || ps, receiptLabels[rs] || rs, job.notes,
    ].map(toCsvValue).join(',');
  });

  const csv = [headers.map(toCsvValue).join(','), ...rows].join('\n');
  const dateStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

  return new NextResponse('﻿' + csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="rides-${dateStr}.csv"; filename*=UTF-8''${encodeURIComponent(`נסיעות-${dateStr}.csv`)}`,
    },
  });
}
