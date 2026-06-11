import { formatCurrency, type Job } from './jobs';

const vehicleLabels: Record<Job['vehicleType'], string> = { '5-seater': 'רכב 5 מקומות', '7-seater': 'רכב 7 מקומות', van: 'ואן', truck: 'משאית' };
const paymentLabels: Record<Job['paymentStatus'], string> = { unpaid: 'לא שולם', deposit: 'מקדמה', paid: 'שולם', invoice: 'חשבון לקוח' };

function esc(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatDate(date: string) {
  const [y, m, d] = date.split('-');
  return `${Number(d)}.${Number(m)}.${y}`;
}

export function printReceipt(job: Job) {
  const rows: Array<[string, string]> = [
    ['מספר נסיעה', job.id],
    ['תאריך ושעה', `${formatDate(job.date)} · ${job.time}`],
    ['לכבוד', `${job.client || '—'}${job.company ? ` / ${job.company}` : ''}`],
    ['מסלול', `מ־${job.from} אל ${job.to}`],
    ['רכב / עבודה', `${vehicleLabels[job.vehicleType]}${job.workType ? ` · ${job.workType}` : ''}`],
    ['נהג', job.driver || '—'],
    ['סטטוס תשלום', paymentLabels[job.paymentStatus]],
    ['הערות', job.notes || '—'],
  ];

  const html = `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<title>קבלה · ${esc(job.client || job.company || job.id)}</title>
<style>
  body { font-family: "Noto Sans Hebrew", "Assistant", "Rubik", sans-serif; color: #182326; margin: 0; padding: 28px; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #123f38; padding-bottom: 14px; margin-bottom: 18px; }
  .brand { font-size: 12px; font-weight: 900; letter-spacing: .14em; text-transform: uppercase; color: #123f38; margin: 0 0 6px; }
  h1 { margin: 0; font-size: 26px; letter-spacing: -.03em; }
  .total { font-size: 28px; font-weight: 900; color: #123f38; }
  dl { display: grid; grid-template-columns: 120px 1fr; gap: 10px 16px; margin: 0; }
  dt { color: #66747a; font-size: 11px; text-transform: uppercase; letter-spacing: .08em; font-weight: 900; }
  dd { margin: 0; font-size: 14px; }
  .foot { margin-top: 26px; padding-top: 12px; border-top: 1px solid #ddd2bd; color: #66747a; font-size: 12px; }
</style>
</head>
<body>
  <div class="head">
    <div><p class="brand">מסלול CRM</p><h1>קבלה לנסיעה</h1></div>
    <div class="total">${formatCurrency(job.price)}</div>
  </div>
  <dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
  <p class="foot">הופק בתאריך ${formatDate(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date()))}</p>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=480,height=640');
  if (!win) { alert('יש לאפשר חלונות קופצים כדי להדפיס קבלה'); return; }
  win.document.write(html);
  win.document.close();
}
