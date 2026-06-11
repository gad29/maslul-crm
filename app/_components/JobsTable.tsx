'use client';

import { formatCurrency, vehicleTypes, yearKey, type Job } from '@/lib/jobs';

const vehicleLabels: Record<Job['vehicleType'], string> = { '5-seater': 'רכב 5 מקומות', '7-seater': 'רכב 7 מקומות', van: 'ואן', truck: 'משאית' };
const paymentLabels: Record<Job['paymentStatus'], string> = { unpaid: 'לא שולם', deposit: 'מקדמה', paid: 'שולם', invoice: 'חשבון לקוח' };
const receiptLabels: Record<Job['receiptStatus'], string> = { 'not sent': 'לא נשלחה', sent: 'נשלחה', printed: 'הודפסה' };

function formatDate(date: string) {
  return new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem' }).format(new Date(`${date}T12:00:00`));
}

function unique(values: Array<string | undefined>) {
  return Array.from(new Set(values.map((v) => (v || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'he'));
}

export type Filters = { q: string; date: string; company: string; driver: string; vehicleType: string; region: string; month: string; year: string };
export const initialFilters: Filters = { q: '', date: '', company: '', driver: '', vehicleType: '', region: '', month: '', year: '' };

type Props = {
  jobs: Job[];
  filters: Filters;
  setFilters: (filters: Filters) => void;
  selectedId: string;
  onSelect: (id: string) => void;
  onEdit: (job: Job) => void;
  onDelete: (id: string) => void;
  onPrintReceipt: (job: Job) => void;
  isAdmin: boolean;
};

export default function JobsTable({ jobs, filters, setFilters, selectedId, onSelect, onEdit, onDelete, onPrintReceipt, isAdmin }: Props) {
  const filteredTotal = jobs.reduce((sum, job) => sum + job.price, 0);
  const urgentJobs = jobs.filter((job) => job.paymentStatus !== 'paid' || job.receiptStatus === 'not sent').length;

  return <section className="panel jobs-panel">
    <div className="section-head">
      <div><p className="eyebrow">יומן נסיעות</p><h2>{jobs.length} נסיעות</h2></div>
      <div className="ledger-kpis"><span>{formatCurrency(filteredTotal)} בסינון</span><span>{urgentJobs} לטיפול</span></div>
    </div>
    <div className="filters">
      <input placeholder="חיפוש לקוח, מסלול, הערות…" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
      <input type="date" value={filters.date} onChange={(e) => setFilters({ ...filters, date: e.target.value })} />
      <select value={filters.company} onChange={(e) => setFilters({ ...filters, company: e.target.value })}><option value="">כל החברות</option>{unique(jobs.map((j) => j.company)).map((v) => <option key={v}>{v}</option>)}</select>
      <select value={filters.driver} onChange={(e) => setFilters({ ...filters, driver: e.target.value })}><option value="">כל הנהגים</option>{unique(jobs.map((j) => j.driver)).map((v) => <option key={v}>{v}</option>)}</select>
      <select value={filters.vehicleType} onChange={(e) => setFilters({ ...filters, vehicleType: e.target.value })}><option value="">כל הרכבים</option>{vehicleTypes.map((v) => <option key={v} value={v}>{vehicleLabels[v]}</option>)}</select>
      <select value={filters.region} onChange={(e) => setFilters({ ...filters, region: e.target.value })}><option value="">כל האזורים</option>{unique(jobs.map((j) => j.region)).map((v) => <option key={v}>{v}</option>)}</select>
      <input type="month" value={filters.month} onChange={(e) => setFilters({ ...filters, month: e.target.value })} />
      <select value={filters.year} onChange={(e) => setFilters({ ...filters, year: e.target.value })}><option value="">כל השנים</option>{unique(jobs.map((j) => yearKey(j.date))).map((v) => <option key={v}>{v}</option>)}</select>
      <button onClick={() => setFilters(initialFilters)}>ניקוי סינון</button>
    </div>
    <div className="table-wrap">
      <table>
        <thead><tr><th>תאריך</th><th>לקוח / חברה</th><th>מסלול</th><th>רכב</th><th>נהג</th><th>מחיר</th><th>תשלום</th><th>קבלה</th><th></th></tr></thead>
        <tbody>
          {jobs.map((job) => <tr key={job.id} className={selectedId === job.id ? 'selected' : ''} onClick={() => onSelect(job.id)}>
            <td><b>{formatDate(job.date)}</b><small>{job.time}</small></td>
            <td><b>{job.client || '—'}</b><small>{job.company || 'ללא חברה'}</small></td>
            <td><b>{job.from}</b><small>אל {job.to}</small></td>
            <td>{vehicleLabels[job.vehicleType]}<small>{job.workType}</small></td>
            <td>{job.driver || '—'}<small>נלקח ע״י {job.takenBy || '—'}</small></td>
            <td><b>{formatCurrency(job.price)}</b></td>
            <td><span className={`pill ${job.paymentStatus}`}>{paymentLabels[job.paymentStatus]}</span></td>
            <td>{receiptLabels[job.receiptStatus]}</td>
            <td><div className="row-actions">
              <button onClick={(e) => { e.stopPropagation(); onPrintReceipt(job); }}>קבלה</button>
              <button onClick={(e) => { e.stopPropagation(); onEdit(job); }}>עריכה</button>
              {isAdmin && <button onClick={(e) => { e.stopPropagation(); onDelete(job.id); }}>מחיקה</button>}
            </div></td>
          </tr>)}
          {jobs.length === 0 ? <tr><td colSpan={9} className="empty-row">לא נמצאו נסיעות שתואמות לסינון הנוכחי.</td></tr> : null}
        </tbody>
      </table>
    </div>
  </section>;
}
