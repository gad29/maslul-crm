'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { emptyJob, fixedLocations, formatCurrency, monthKey, yearKey, type Job } from '@/lib/jobs';
import { printReceipt } from '@/lib/receipt-print';
import Summary from './Summary';
import JobForm from './JobForm';
import Receipt from './Receipt';
import JobsTable, { initialFilters, type Filters } from './JobsTable';

type User = { id: string; name: string; email: string; role: 'ADMIN' | 'WORKER' };

function unique(values: Array<string | undefined>) {
  return Array.from(new Set(values.map((v) => (v || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'he'));
}

export default function Dashboard({ user }: { user: User }) {
  const router = useRouter();
  const isAdmin = user.role === 'ADMIN';

  const [jobs, setJobs] = useState<Job[]>([]);
  const [draft, setDraft] = useState<Job>(() => ({ ...emptyJob(), takenById: user.id, takenBy: user.name }));
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [selectedId, setSelectedId] = useState('');
  const [notice, setNotice] = useState('');
  const [users, setUsers] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [queue, setQueue] = useState<Job[]>([]);

  const fetchJobs = useCallback(async () => {
    try {
      const res = await fetch('/api/jobs');
      const data = await res.json();
      if (data.success) setJobs(data.jobs);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchJobs().finally(() => setLoading(false));
    if (isAdmin) {
      fetch('/api/admin/users').then((r) => r.json()).then((data) => {
        if (data.success) setUsers(data.users.filter((u: { isActive: boolean }) => u.isActive).map((u: { id: string; name: string }) => ({ id: u.id, name: u.name })));
      }).catch(() => {});
    }
  }, [fetchJobs, isAdmin]);

  useEffect(() => { if (!notice) return; const timeout = window.setTimeout(() => setNotice(''), 2600); return () => window.clearTimeout(timeout); }, [notice]);

  const selectedJob = jobs.find((job) => job.id === selectedId) || null;
  const locationOptions = useMemo(() => unique([...fixedLocations, ...jobs.map((j) => j.from), ...jobs.map((j) => j.to)]), [jobs]);

  const filteredJobs = useMemo(() => jobs.filter((job) => {
    const haystack = `${job.id} ${job.client} ${job.company} ${job.from} ${job.to} ${job.driver} ${job.takenBy} ${job.region} ${job.notes} ${job.workType}`.toLowerCase();
    return (!filters.q || haystack.includes(filters.q.toLowerCase())) && (!filters.date || job.date === filters.date) && (!filters.company || job.company === filters.company) && (!filters.driver || job.driver === filters.driver) && (!filters.vehicleType || job.vehicleType === filters.vehicleType) && (!filters.region || job.region === filters.region) && (!filters.month || monthKey(job.date) === filters.month) && (!filters.year || yearKey(job.date) === filters.year);
  }), [jobs, filters]);

  async function saveJob() {
    if (!draft.date || !draft.time || !draft.from.trim() || !draft.to.trim()) {
      alert('יש למלא תאריך, שעה, מקום איסוף ויעד הורדה לפני שמירה.');
      return;
    }

    const isEdit = jobs.some((j) => j.id === draft.id);
    const body = {
      date: draft.date,
      time: draft.time,
      vehicleType: draft.vehicleType,
      workType: draft.workType,
      driver: draft.driver,
      client: draft.client,
      company: draft.company,
      from: draft.from,
      to: draft.to,
      region: draft.region,
      price: draft.price,
      paymentStatus: draft.paymentStatus,
      receiptStatus: draft.receiptStatus,
      notes: draft.notes,
      takenById: isAdmin ? (draft.takenById || user.id) : user.id,
    };

    try {
      const res = await fetch(isEdit ? `/api/jobs/${draft.id}` : '/api/jobs', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        await fetchJobs();
        setSelectedId(data.job.id);
        setDraft({ ...emptyJob(), takenById: user.id, takenBy: user.name });
        setNotice('הנסיעה נשמרה ביומן');
      } else {
        alert(data.error || 'שגיאה בשמירה');
      }
    } catch {
      alert('שגיאת תקשורת');
    }
  }

  function editJob(job: Job) { setDraft(job); setSelectedId(job.id); }

  function newRoute() {
    setDraft({ ...emptyJob(), takenById: user.id, takenBy: user.name });
    setSelectedId('');
    document.querySelector('.job-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function validDraft() {
    if (!draft.date || !draft.time || !draft.from.trim() || !draft.to.trim()) {
      alert('יש למלא תאריך, שעה, מקום איסוף ויעד הורדה.');
      return false;
    }
    return true;
  }

  function addToQueue() {
    if (!validDraft()) return;
    setQueue((q) => [...q, { ...draft, id: crypto.randomUUID() }]);
    // Keep date/company/region so adding several rides for the same day is fast
    setDraft({ ...draft, id: crypto.randomUUID(), time: draft.time, client: '', from: '', to: '', price: 0, notes: '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    setNotice('הנסיעה נוספה לרשימה');
  }

  async function saveQueue() {
    if (queue.length === 0) return;
    try {
      const res = await fetch('/api/jobs/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobs: queue.map((j) => ({
            date: j.date, time: j.time, vehicleType: j.vehicleType, workType: j.workType,
            driver: j.driver, client: j.client, company: j.company, from: j.from, to: j.to,
            region: j.region, price: j.price, paymentStatus: j.paymentStatus,
            receiptStatus: j.receiptStatus, notes: j.notes,
            takenById: isAdmin ? (j.takenById || user.id) : user.id,
          })),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setQueue([]);
        await fetchJobs();
        setNotice(`נשמרו ${data.created} נסיעות ביומן`);
      } else {
        alert(data.error || 'שגיאה בשמירה');
      }
    } catch {
      alert('שגיאת תקשורת');
    }
  }

  async function handlePrintReceipt(job: Job) {
    printReceipt(job);
    if (job.receiptStatus !== 'printed') {
      try {
        const res = await fetch(`/api/jobs/${job.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ receiptStatus: 'printed' }),
        });
        if ((await res.json()).success) await fetchJobs();
      } catch { /* receipt still printed */ }
    }
  }

  async function deleteJob(id: string) {
    if (!confirm('למחוק את הנסיעה?')) return;
    try {
      const res = await fetch(`/api/jobs/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        await fetchJobs();
        if (selectedId === id) setSelectedId('');
      }
    } catch {
      alert('שגיאה במחיקה');
    }
  }

  async function exportCsv() {
    window.location.href = '/api/jobs/export';
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  if (loading) {
    return <main className="shell"><div className="panel" style={{ padding: '40px', textAlign: 'center' }}><p className="muted">טוען נתונים…</p></div></main>;
  }

  return <main className="shell">
    {notice ? <div className="toast" role="status">{notice}</div> : null}
    <header className="hero">
      <div><p className="eyebrow">מסלול CRM</p><h1>נסיעות, קבלות והכנסות ביומן אחד.</h1><p className="muted">שלום {user.name} · {isAdmin ? 'מנהל' : 'מוקדן'}</p></div>
      <div className="actions">
        <button className="primary" onClick={newRoute}>+ נסיעה חדשה</button>
        <button onClick={exportCsv}>ייצוא נתונים</button>
        {isAdmin && <button onClick={() => router.push('/admin/import')}>ייבוא מאקסל</button>}
        {isAdmin && <button onClick={() => router.push('/admin/finance')}>מעקב תשלומים</button>}
        {isAdmin && <button onClick={() => router.push('/admin')}>ניהול משתמשים</button>}
        <button onClick={logout}>יציאה</button>
      </div>
    </header>
    <Summary jobs={isAdmin ? jobs : filteredJobs} />
    {queue.length > 0 && (
      <section className="panel" style={{ padding: '20px' }}>
        <div className="section-head">
          <div><p className="eyebrow">רשימה לשמירה</p><h2>{queue.length} נסיעות ממתינות · {formatCurrency(queue.reduce((s, j) => s + j.price, 0))}</h2></div>
          <div className="actions">
            <button className="primary" onClick={saveQueue}>שמירת הכל ({queue.length})</button>
            <button onClick={() => setQueue([])}>ניקוי רשימה</button>
          </div>
        </div>
        <div className="queue-list">
          {queue.map((j, i) => <div className="queue-item" key={j.id}>
            <span><b>{j.date.split('-').reverse().map(Number).join('.')} {j.time}</b> · {j.client || j.company || '—'} · {j.from} ← {j.to} <small>{formatCurrency(j.price)}</small></span>
            <button onClick={() => setQueue((q) => q.filter((_, idx) => idx !== i))}>הסרה</button>
          </div>)}
        </div>
      </section>
    )}
    <section className="workspace">
      <JobForm
        draft={draft}
        setDraft={setDraft}
        onSave={saveJob}
        onQueue={addToQueue}
        onReset={() => setDraft({ ...emptyJob(), takenById: user.id, takenBy: user.name })}
        locationOptions={locationOptions}
        isAdmin={isAdmin}
        currentUserName={user.name}
        users={users}
      />
      <Receipt job={selectedJob} />
    </section>
    <JobsTable
      jobs={filteredJobs}
      filters={filters}
      setFilters={setFilters}
      selectedId={selectedId}
      onSelect={setSelectedId}
      onEdit={editJob}
      onDelete={deleteJob}
      onPrintReceipt={handlePrintReceipt}
      isAdmin={isAdmin}
    />
    <button className="fab" onClick={newRoute} aria-label="נסיעה חדשה">+</button>
  </main>;
}
