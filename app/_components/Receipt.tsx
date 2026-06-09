'use client';

import { formatCurrency, type Job } from '@/lib/jobs';

const vehicleLabels: Record<Job['vehicleType'], string> = { '5-seater': 'רכב 5 מקומות', '7-seater': 'רכב 7 מקומות', van: 'ואן', truck: 'משאית' };
const paymentLabels: Record<Job['paymentStatus'], string> = { unpaid: 'לא שולם', deposit: 'מקדמה', paid: 'שולם', invoice: 'חשבון לקוח' };

function formatDate(date: string) {
  return new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem' }).format(new Date(`${date}T12:00:00`));
}

export default function Receipt({ job }: { job: Job | null }) {
  if (!job) return <section className="panel receipt"><p className="eyebrow">קבלה</p><h2>בחר נסיעה</h2><p className="muted">בחר שורה ביומן כדי להפיק קבלה פשוטה ללקוח או להנהלת חשבונות.</p></section>;
  return <section className="panel receipt" id="receipt-template">
    <div className="receipt-top"><div><p className="eyebrow">מסלול CRM</p><h2>קבלה לנסיעה</h2></div><strong>{formatCurrency(job.price)}</strong></div>
    <dl><dt>מספר נסיעה</dt><dd dir="ltr">{job.id}</dd><dt>תאריך ושעה</dt><dd>{formatDate(job.date)} · {job.time}</dd><dt>לכבוד</dt><dd>{job.client || '—'} / {job.company || '—'}</dd><dt>מסלול</dt><dd>מ־{job.from} אל {job.to}</dd><dt>רכב / עבודה</dt><dd>{vehicleLabels[job.vehicleType]} · {job.workType}</dd><dt>נהג</dt><dd>{job.driver || '—'}</dd><dt>סטטוס תשלום</dt><dd>{paymentLabels[job.paymentStatus]}</dd><dt>הערות</dt><dd>{job.notes || '—'}</dd></dl>
    <button type="button" onClick={() => window.print()}>הדפסת קבלה</button>
  </section>;
}
