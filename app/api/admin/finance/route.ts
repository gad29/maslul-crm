import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, isErrorResponse, jsonOk } from '@/lib/api-helpers';
import { jobToUI } from '@/lib/enum-maps';

export async function GET(request: NextRequest) {
  const result = await requireAdmin(request);
  if (isErrorResponse(result)) return result;

  const year = request.nextUrl.searchParams.get('year') || '';

  const jobs = await prisma.job.findMany({
    where: year ? { date: { startsWith: `${year}-` } } : undefined,
    include: { takenBy: { select: { id: true, name: true } } },
    orderBy: [{ date: 'desc' }, { time: 'desc' }],
  });

  const totals = { billed: 0, paid: 0, outstanding: 0, jobs: jobs.length, openJobs: 0 };
  const monthly = new Map<string, { month: string; billed: number; paid: number; outstanding: number; count: number; openCount: number }>();
  const companies = new Map<string, { company: string; billed: number; paid: number; outstanding: number; count: number; openCount: number; oldestUnpaid: string }>();

  for (const job of jobs) {
    const price = Number(job.price);
    const isPaid = job.paymentStatus === 'PAID';
    const month = job.date.slice(0, 7);
    const companyKey = job.company.trim() || job.client.trim() || 'ללא חברה';

    totals.billed += price;
    if (isPaid) totals.paid += price;
    else { totals.outstanding += price; totals.openJobs += 1; }

    const m = monthly.get(month) || { month, billed: 0, paid: 0, outstanding: 0, count: 0, openCount: 0 };
    m.billed += price;
    m.count += 1;
    if (isPaid) m.paid += price;
    else { m.outstanding += price; m.openCount += 1; }
    monthly.set(month, m);

    const c = companies.get(companyKey) || { company: companyKey, billed: 0, paid: 0, outstanding: 0, count: 0, openCount: 0, oldestUnpaid: '' };
    c.billed += price;
    c.count += 1;
    if (isPaid) c.paid += price;
    else {
      c.outstanding += price;
      c.openCount += 1;
      if (!c.oldestUnpaid || job.date < c.oldestUnpaid) c.oldestUnpaid = job.date;
    }
    companies.set(companyKey, c);
  }

  const allYears = await prisma.job.findMany({ select: { date: true }, distinct: ['date'] });
  const years = Array.from(new Set(allYears.map((j) => j.date.slice(0, 4)))).sort().reverse();

  return jsonOk({
    totals,
    monthly: Array.from(monthly.values()).sort((a, b) => b.month.localeCompare(a.month)),
    companies: Array.from(companies.values()).sort((a, b) => b.outstanding - a.outstanding),
    openJobs: jobs.filter((j) => j.paymentStatus !== 'PAID').map(jobToUI),
    years,
  });
}
