'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

type User = {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'WORKER';
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

const roleLabels: Record<string, string> = { ADMIN: 'מנהל', WORKER: 'מוקדן' };

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));
}

export default function AdminPage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'WORKER' });
  const [error, setError] = useState('');
  const [passwordResetId, setPasswordResetId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');

  async function fetchUsers() {
    const res = await fetch('/api/admin/users');
    const data = await res.json();
    if (data.success) setUsers(data.users);
  }

  useEffect(() => { fetchUsers().finally(() => setLoading(false)); }, []);

  function startCreate() {
    setForm({ name: '', email: '', password: '', role: 'WORKER' });
    setEditingId(null);
    setShowForm(true);
    setError('');
  }

  function startEdit(user: User) {
    setForm({ name: user.name, email: user.email, password: '', role: user.role });
    setEditingId(user.id);
    setShowForm(true);
    setError('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      if (editingId) {
        const res = await fetch(`/api/admin/users/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: form.name, email: form.email, role: form.role }),
        });
        const data = await res.json();
        if (!data.success) { setError(data.error); return; }
      } else {
        const res = await fetch('/api/admin/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
        const data = await res.json();
        if (!data.success) { setError(data.error); return; }
      }
      setShowForm(false);
      await fetchUsers();
    } catch {
      setError('שגיאת תקשורת');
    }
  }

  async function toggleActive(user: User) {
    if (user.isActive && !confirm(`להשבית את ${user.name}?`)) return;
    await fetch(`/api/admin/users/${user.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !user.isActive }),
    });
    await fetchUsers();
  }

  async function resetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!passwordResetId) return;
    const res = await fetch(`/api/admin/users/${passwordResetId}/password`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: newPassword }),
    });
    const data = await res.json();
    if (data.success) {
      setPasswordResetId(null);
      setNewPassword('');
      alert('הסיסמה עודכנה בהצלחה');
    } else {
      alert(data.error || 'שגיאה');
    }
  }

  if (loading) return <main className="shell"><div className="panel" style={{ padding: '40px', textAlign: 'center' }}><p className="muted">טוען…</p></div></main>;

  return <main className="shell">
    <header className="hero">
      <div><p className="eyebrow">מסלול CRM</p><h1>ניהול משתמשים</h1></div>
      <div className="actions">
        <button onClick={startCreate}>הוספת עובד</button>
        <button onClick={() => router.push('/')}>חזרה ליומן</button>
      </div>
    </header>

    {showForm && (
      <section className="panel" style={{ padding: '20px' }}>
        <div className="section-head"><div><p className="eyebrow">{editingId ? 'עריכת עובד' : 'הוספת עובד חדש'}</p><h2>{editingId ? 'עדכון פרטים' : 'יצירת חשבון'}</h2></div><button onClick={() => setShowForm(false)}>ביטול</button></div>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>שם<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="שם מלא" required /></label>
            <label>אימייל<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.co.il" required dir="ltr" /></label>
            {!editingId && <label>סיסמה<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="6 תווים לפחות" required minLength={6} /></label>}
            <label>תפקיד<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="WORKER">מוקדן</option><option value="ADMIN">מנהל</option></select></label>
          </div>
          {error && <p className="error" role="alert" style={{ marginTop: '10px' }}>{error}</p>}
          <button className="primary" type="submit" style={{ marginTop: '14px' }}>{editingId ? 'עדכון' : 'יצירת חשבון'}</button>
        </form>
      </section>
    )}

    {passwordResetId && (
      <section className="panel" style={{ padding: '20px' }}>
        <div className="section-head"><div><p className="eyebrow">איפוס סיסמה</p><h2>{users.find((u) => u.id === passwordResetId)?.name}</h2></div><button onClick={() => setPasswordResetId(null)}>ביטול</button></div>
        <form onSubmit={resetPassword} className="form-grid">
          <label>סיסמה חדשה<input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="6 תווים לפחות" required minLength={6} /></label>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}><button className="primary" type="submit">שמירת סיסמה</button></div>
        </form>
      </section>
    )}

    <section className="panel jobs-panel">
      <div className="table-wrap">
        <table style={{ minWidth: '700px' }}>
          <thead><tr><th>שם</th><th>אימייל</th><th>תפקיד</th><th>סטטוס</th><th>כניסה אחרונה</th><th></th></tr></thead>
          <tbody>
            {users.map((user) => <tr key={user.id}>
              <td><b>{user.name}</b></td>
              <td dir="ltr">{user.email}</td>
              <td>{roleLabels[user.role]}</td>
              <td><span className={`pill ${user.isActive ? 'paid' : 'unpaid'}`}>{user.isActive ? 'פעיל' : 'מושבת'}</span></td>
              <td>{user.lastLoginAt ? formatDate(user.lastLoginAt) : '—'}</td>
              <td><div className="row-actions">
                <button onClick={() => startEdit(user)}>עריכה</button>
                <button onClick={() => { setPasswordResetId(user.id); setNewPassword(''); }}>סיסמה</button>
                <button onClick={() => toggleActive(user)}>{user.isActive ? 'השבתה' : 'הפעלה'}</button>
              </div></td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </section>
  </main>;
}
