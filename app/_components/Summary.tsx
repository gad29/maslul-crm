'use client';

import { formatCurrency, monthKey, yearKey, vehicleTypes, type Job } from '@/lib/jobs';

const vehicleLabels: Record<Job['vehicleType'], string> = { '5-seater': 'רכב 5 מקומות', '7-seater': 'רכב 7 מקומות', van: 'ואן', truck: 'משאית' };

const israelMonthFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit' });
const israelYearFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric' });
function formatterPart(formatter: Intl.DateTimeFormat, date: Date, type: Intl.DateTimeFormatPartTypes) { return formatter.formatToParts(date).find((part) => part.type === type)?.value || ''; }
function israelDateKey(date = new Date()) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' });
  return `${formatterPart(f, date, 'year')}-${formatterPart(f, date, 'month')}-${formatterPart(f, date, 'day')}`;
}
function israelMonthKey(date = new Date()) { return `${formatterPart(israelMonthFormatter, date, 'year')}-${formatterPart(israelMonthFormatter, date, 'month')}`; }
function israelYearKey(date = new Date()) { return formatterPart(israelYearFormatter, date, 'year'); }

export default function Summary({ jobs }: { jobs: Job[] }) {
  const now = new Date();
  const todayKey = israelDateKey(now);
  const monthK = israelMonthKey(now);
  const yearK = israelYearKey(now);

  const today = jobs.filter((j) => j.date === todayKey);
  const thisMonth = jobs.filter((j) => monthKey(j.date) === monthK);
  const thisYear = jobs.filter((j) => yearKey(j.date) === yearK);
  const unpaidTotal = jobs.filter((j) => j.paymentStatus === 'unpaid' || j.paymentStatus === 'deposit').reduce((s, j) => s + j.price, 0);
  const receiptsTodo = jobs.filter((j) => j.receiptStatus === 'not sent').length;
  const countByVehicle = vehicleTypes.map((type) => ({ type, count: jobs.filter((j) => j.vehicleType === type).length }));
  const topClients = Object.entries(jobs.reduce<Record<string, number>>((acc, job) => { const key = job.company || job.client || 'לא ידוע'; acc[key] = (acc[key] || 0) + job.price; return acc; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const topRoutes = Object.entries(jobs.reduce<Record<string, number>>((acc, job) => { const key = `מ־${job.from} אל ${job.to}`; acc[key] = (acc[key] || 0) + 1; return acc; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 4);

  return <section className="summary-grid">
    <div className="metric"><span>היום</span><strong>{formatCurrency(today.reduce((s, j) => s + j.price, 0))}</strong><em>{today.length} נסיעות</em></div>
    <div className="metric"><span>החודש</span><strong>{formatCurrency(thisMonth.reduce((s, j) => s + j.price, 0))}</strong><em>{thisMonth.length} נסיעות</em></div>
    <div className="metric"><span>השנה</span><strong>{formatCurrency(thisYear.reduce((s, j) => s + j.price, 0))}</strong><em>{thisYear.length} נסיעות</em></div>
    <div className="metric metric-alert"><span>פתוח לגבייה</span><strong>{formatCurrency(unpaidTotal)}</strong><em>{receiptsTodo} קבלות לטיפול</em></div>
    <div className="panel mini"><p className="eyebrow">חלוקה לפי רכבים</p>{countByVehicle.map((row) => <div className="bar-row" key={row.type}><span>{vehicleLabels[row.type]}</span><b>{row.count}</b></div>)}</div>
    <div className="panel mini"><p className="eyebrow">לקוחות מובילים</p>{topClients.map(([name, value]) => <div className="bar-row" key={name}><span>{name}</span><b>{formatCurrency(value)}</b></div>)}</div>
    <div className="panel mini"><p className="eyebrow">מסלולים נפוצים</p>{topRoutes.map(([route, count]) => <div className="bar-row" key={route}><span>{route}</span><b>{count}</b></div>)}</div>
  </section>;
}
