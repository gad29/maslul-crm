'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatCurrency, type Job } from '@/lib/jobs';

type Totals = { billed: number; paid: number; outstanding: number; jobs: number; openJobs: number };
type MonthRow = { month: string; billed: number; paid: number; outstanding: number; count: number; openCount: number };
type CompanyRow = { company: string; billed: number; paid: number; outstanding: number; count: number; openCount: number; oldestUnpaid: string };

const paymentLabels: Record<string, string> = { unpaid: 'לא שולם', deposit: 'מקדמה', paid: 'שולם', invoice: 'חשבון לקוח' };
const monthNames = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];

function monthLabel(month: string) {
  const [y, m] = month.split('-');
  return `${monthNames[Number(m) - 1] || month} ${y}`;
}

function formatDate(date: string) {
  const [y, m, d] = date.split('-');
  return `${Number(d)}.${Number(m)}.${y}`;
}

function daysAgo(date: string) {
  const diff = Date.now() - new Date(`${date}T00:00:00`).getTime();
  return Math.max(0, Math.floor(diff / 86400000));
}

export default function FinancePage() {
  const router = useRouter();
  const [totals, setTotals] = useState<Totals | null>(null);
  const [monthly, setMonthly] = useState<MonthRow[]>([]);
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [openJobs, setOpenJobs] = useState<Job[]>([]);
  const [years, setYears] = useState<string[]>([]);
  const [year, setYear] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  const fetchData = useCallback(async (selectedYear: string) => {
    const res = await fetch(`/api/admin/finance${selectedYear ? `?year=${selectedYear}` : ''}`);
    const data = await res.json();
    if (data.success) {
      setTotals(data.totals);
      setMonthly(data.monthly);
      setCompanies(data.companies);
      setOpenJobs(data.openJobs);
      setYears(data.years);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchData(year).finally(() => setLoading(false));
  }, [fetchData, year]);

  useEffect(() => { if (!notice) return; const t = window.setTimeout(() => setNotice(''), 2600); return () => window.clearTimeout(t); }, [notice]);

  async function markPaid(job: Job) {
    if (!confirm(`לסמן את הנסיעה של ${job.client || job.company || 'הלקוח'} (${formatCurrency(job.price)}) כשולמה?`)) return;
    const res = await fetch(`/api/jobs/${job.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentStatus: 'paid' }),
    });
    const data = await res.json();
    if (data.success) {
      setNotice('התשלום נרשם');
      await fetchData(year);
    } else {
      alert(data.error || 'שגיאה בעדכון');
    }
  }

  const filteredOpenJobs = useMemo(() => {
    if (!companyFilter) return openJobs;
    return openJobs.filter((j) => (j.company.trim() || j.client.trim() || 'ללא חברה') === companyFilter);
  }, [openJobs, companyFilter]);

  const debtors = useMemo(() => companies.filter((c) => c.outstanding > 0), [companies]);

  if (loading || !totals) {
    return <main className="shell"><div className="panel" style={{ padding: '40px', textAlign: 'center' }}><p className="muted">טוען נתונים…</p></div></main>;
  }

  return <main className="shell">
    {notice ? <div className="toast" role="status">{notice}</div> : null}
    <header className="hero">
      <div><p className="eyebrow">מסלול CRM</p><h1>מעקב תשלומים וחובות</h1></div>
      <div className="actions">
        <select value={year} onChange={(e) => { setYear(e.target.value); setCompanyFilter(''); }} style={{ width: 'auto' }} aria-label="סינון לפי שנה">
          <option value="">כל השנים</option>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <button onClick={() => router.push('/admin')}>ניהול משתמשים</button>
        <button onClick={() => router.push('/')}>חזרה ליומן</button>
      </div>
    </header>

    <section className="summary-grid finance-metrics">
      <article className="metric"><span>סה״כ חיוב{year ? ` · ${year}` : ''}</span><strong>{formatCurrency(totals.billed)}</strong><em>{totals.jobs} נסיעות</em></article>
      <article className="metric"><span>שולם בפועל</span><strong>{formatCurrency(totals.paid)}</strong><em>{totals.billed > 0 ? `${Math.round((totals.paid / totals.billed) * 100)}% נגבה` : '—'}</em></article>
      <article className="metric metric-alert"><span>פתוח לגבייה</span><strong>{formatCurrency(totals.outstanding)}</strong><em>{totals.openJobs} נסיעות ממתינות לתשלום</em></article>
    </section>

    <section className="panel jobs-panel">
      <div className="section-head">
        <div><p className="eyebrow">חברות שחייבות</p><h2>יתרות פתוחות לפי חברה</h2></div>
        {companyFilter && <button onClick={() => setCompanyFilter('')}>ניקוי בחירה: {companyFilter}</button>}
      </div>
      <div className="table-wrap">
        <table style={{ minWidth: '700px' }}>
          <thead><tr><th>חברה / לקוח</th><th>חוב פתוח</th><th>נסיעות פתוחות</th><th>חוב ישן מ־</th><th>סה״כ חויב</th><th>סה״כ שולם</th></tr></thead>
          <tbody>
            {debtors.length === 0 && <tr><td colSpan={6} className="empty-row">אין חובות פתוחים 🎉</td></tr>}
            {debtors.map((c) => <tr key={c.company} className={companyFilter === c.company ? 'selected' : ''} onClick={() => setCompanyFilter(companyFilter === c.company ? '' : c.company)}>
              <td><b>{c.company}</b></td>
              <td><b style={{ color: 'var(--bad)' }}>{formatCurrency(c.outstanding)}</b></td>
              <td>{c.openCount}</td>
              <td>{c.oldestUnpaid ? <>{formatDate(c.oldestUnpaid)}<small>{daysAgo(c.oldestUnpaid)} ימים</small></> : '—'}</td>
              <td>{formatCurrency(c.billed)}</td>
              <td>{formatCurrency(c.paid)}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </section>

    <section className="panel jobs-panel">
      <div className="section-head">
        <div><p className="eyebrow">תשלומים פתוחים</p><h2>{companyFilter ? `נסיעות פתוחות · ${companyFilter}` : 'כל הנסיעות הממתינות לתשלום'}</h2></div>
        <div className="ledger-kpis"><span>{formatCurrency(filteredOpenJobs.reduce((sum, j) => sum + j.price, 0))} ממתין</span><span>{filteredOpenJobs.length} נסיעות</span></div>
      </div>
      <div className="table-wrap">
        <table style={{ minWidth: '900px' }}>
          <thead><tr><th>תאריך</th><th>לקוח / חברה</th><th>מסלול</th><th>נלקח ע״י</th><th>מחיר</th><th>סטטוס</th><th></th></tr></thead>
          <tbody>
            {filteredOpenJobs.length === 0 && <tr><td colSpan={7} className="empty-row">אין תשלומים פתוחים</td></tr>}
            {filteredOpenJobs.map((job) => <tr key={job.id}>
              <td><b>{formatDate(job.date)}</b><small>{daysAgo(job.date)} ימים</small></td>
              <td><b>{job.client || '—'}</b><small>{job.company}</small></td>
              <td><b>{job.from}</b><small>אל {job.to}</small></td>
              <td>{job.takenBy || '—'}</td>
              <td><b>{formatCurrency(job.price)}</b></td>
              <td><span className={`pill ${job.paymentStatus}`}>{paymentLabels[job.paymentStatus] || job.paymentStatus}</span></td>
              <td><div className="row-actions"><button className="primary" onClick={() => markPaid(job)}>סימון כשולם</button></div></td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </section>

    <section className="panel jobs-panel">
      <div className="section-head">
        <div><p className="eyebrow">סיכום חודשי</p><h2>הכנסות וגבייה לפי חודש</h2></div>
      </div>
      <div className="table-wrap">
        <table style={{ minWidth: '700px' }}>
          <thead><tr><th>חודש</th><th>נסיעות</th><th>סה״כ חיוב</th><th>שולם</th><th>פתוח</th><th>אחוז גבייה</th></tr></thead>
          <tbody>
            {monthly.length === 0 && <tr><td colSpan={6} className="empty-row">אין נתונים</td></tr>}
            {monthly.map((m) => <tr key={m.month}>
              <td><b>{monthLabel(m.month)}</b></td>
              <td>{m.count}</td>
              <td>{formatCurrency(m.billed)}</td>
              <td style={{ color: 'var(--good)' }}>{formatCurrency(m.paid)}</td>
              <td style={{ color: m.outstanding > 0 ? 'var(--bad)' : 'inherit' }}>{m.outstanding > 0 ? formatCurrency(m.outstanding) : '—'}</td>
              <td><b>{m.billed > 0 ? `${Math.round((m.paid / m.billed) * 100)}%` : '—'}</b></td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </section>
  </main>;
}
