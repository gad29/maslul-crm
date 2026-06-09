'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error || 'שגיאה בהתחברות');
        return;
      }
      router.push('/');
      router.refresh();
    } catch {
      setError('שגיאת תקשורת');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login">
      <form onSubmit={handleSubmit} className="panel login-card">
        <p className="eyebrow">מסלול CRM</p>
        <h1>יומן הסעות שעובד כמו מוקד אמיתי.</h1>
        <p className="muted">כניסת מנהל ומוקדנים למערכת ניהול הנסיעות.</p>
        <label>
          אימייל
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.co.il"
            autoFocus
            required
            dir="ltr"
          />
        </label>
        <label>
          סיסמה
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="סיסמה"
            required
          />
        </label>
        {error ? <p className="error" role="alert">{error}</p> : null}
        <button className="primary" disabled={loading}>
          {loading ? 'מתחבר…' : 'כניסה ליומן'}
        </button>
      </form>
    </main>
  );
}
