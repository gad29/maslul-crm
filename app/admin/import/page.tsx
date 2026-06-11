'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as XLSX from 'xlsx';
import { formatCurrency } from '@/lib/jobs';

type FieldKey = 'date' | 'time' | 'client' | 'company' | 'from' | 'to' | 'driver' | 'vehicleType' | 'workType' | 'region' | 'price' | 'paymentStatus' | 'receiptStatus' | 'notes';

const FIELDS: Array<{ key: FieldKey; label: string; required?: boolean }> = [
  { key: 'date', label: 'תאריך', required: true },
  { key: 'time', label: 'שעה' },
  { key: 'client', label: 'לקוח' },
  { key: 'company', label: 'חברה' },
  { key: 'from', label: 'מקום איסוף', required: true },
  { key: 'to', label: 'יעד הורדה', required: true },
  { key: 'driver', label: 'נהג' },
  { key: 'vehicleType', label: 'רכב' },
  { key: 'workType', label: 'סוג עבודה' },
  { key: 'region', label: 'אזור' },
  { key: 'price', label: 'מחיר' },
  { key: 'paymentStatus', label: 'סטטוס תשלום' },
  { key: 'receiptStatus', label: 'סטטוס קבלה' },
  { key: 'notes', label: 'הערות' },
];

const AUTO_MAP: Array<{ key: FieldKey; patterns: string[] }> = [
  { key: 'date', patterns: ['תאריך', 'date'] },
  { key: 'time', patterns: ['שעה', 'time'] },
  { key: 'client', patterns: ['לקוח', 'שם לקוח', 'נוסע', 'client', 'שם'] },
  { key: 'company', patterns: ['חברה', 'חשבון', 'company'] },
  { key: 'from', patterns: ['איסוף', 'מאיפה', 'מוצא', 'מקור', 'from'] },
  { key: 'to', patterns: ['יעד', 'לאן', 'הורדה', 'to'] },
  { key: 'driver', patterns: ['נהג', 'driver'] },
  { key: 'vehicleType', patterns: ['רכב', 'vehicle'] },
  { key: 'workType', patterns: ['סוג עבודה', 'עבודה', 'work'] },
  { key: 'region', patterns: ['אזור', 'region'] },
  { key: 'price', patterns: ['מחיר', 'סכום', 'עלות', 'price', '₪'] },
  { key: 'paymentStatus', patterns: ['תשלום', 'שולם', 'payment'] },
  { key: 'receiptStatus', patterns: ['קבלה', 'receipt'] },
  { key: 'notes', patterns: ['הערות', 'הערה', 'notes'] },
];

function toDateStr(v: unknown): string {
  if (v instanceof Date && !isNaN(v.getTime())) {
    return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`;
  }
  if (typeof v === 'number' && v > 25569 && v < 80000) {
    const d = new Date(Math.round((v - 25569) * 86400000));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  }
  if (typeof v === 'string') {
    const s = v.trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    const m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
    if (m) {
      const year = m[3].length === 2 ? `20${m[3]}` : m[3];
      return `${year}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    }
  }
  return '';
}

function toTimeStr(v: unknown): string {
  if (v instanceof Date && !isNaN(v.getTime())) {
    return `${String(v.getHours()).padStart(2, '0')}:${String(v.getMinutes()).padStart(2, '0')}`;
  }
  if (typeof v === 'number' && v >= 0 && v < 1) {
    const mins = Math.round(v * 24 * 60);
    return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  }
  if (typeof v === 'string') {
    const m = v.trim().match(/^(\d{1,2}):(\d{2})/);
    if (m) return `${m[1].padStart(2, '0')}:${m[2]}`;
  }
  return '00:00';
}

function toPrice(v: unknown): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') {
    const n = parseFloat(v.replace(/[₪,\s]/g, ''));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function toPayment(v: unknown): string {
  const s = String(v || '').trim();
  if (s.includes('לא שולם')) return 'unpaid';
  if (s.includes('מקדמה')) return 'deposit';
  if (s.includes('חשבון')) return 'invoice';
  if (s.includes('שולם') || /^paid$/i.test(s)) return 'paid';
  if (/^deposit$/i.test(s)) return 'deposit';
  if (/^invoice$/i.test(s)) return 'invoice';
  return 'unpaid';
}

function toVehicle(v: unknown): string {
  const s = String(v || '');
  if (s.includes('7')) return '7-seater';
  if (s.includes('ואן') || /van/i.test(s)) return 'van';
  if (s.includes('משאית') || /truck/i.test(s)) return 'truck';
  return '5-seater';
}

function toReceipt(v: unknown): string {
  const s = String(v || '');
  if (s.includes('הודפס') || /print/i.test(s)) return 'printed';
  if (s.includes('נשלח') || /sent/i.test(s)) return 'sent';
  return 'not sent';
}

export default function ImportPage() {
  const router = useRouter();
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<unknown[][]>([]);
  const [mapping, setMapping] = useState<Partial<Record<FieldKey, number>>>({});
  const [fileName, setFileName] = useState('');
  const [users, setUsers] = useState<{ id: string; name: string }[]>([]);
  const [takenById, setTakenById] = useState('');
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ created: number; skipped: string[] } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/admin/users').then((r) => r.json()).then((data) => {
      if (data.success) setUsers(data.users.filter((u: { isActive: boolean }) => u.isActive));
    }).catch(() => {});
    fetch('/api/auth/me').then((r) => r.json()).then((data) => {
      if (data.success) setTakenById(data.user.id);
    }).catch(() => {});
  }, []);

  async function handleFile(file: File) {
    setError('');
    setResult(null);
    try {
      const wb = XLSX.read(await file.arrayBuffer(), { cellDates: true });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
      if (data.length < 2) { setError('הקובץ ריק או שאין בו שורות נתונים'); return; }

      const headerRow = (data[0] as unknown[]).map((h) => String(h ?? '').trim());
      const auto: Partial<Record<FieldKey, number>> = {};
      headerRow.forEach((header, colIndex) => {
        if (!header) return;
        for (const { key, patterns } of AUTO_MAP) {
          if (auto[key] !== undefined) continue;
          if (patterns.some((p) => header.includes(p) || header.toLowerCase() === p)) { auto[key] = colIndex; break; }
        }
      });

      setFileName(file.name);
      setHeaders(headerRow);
      setRows(data.slice(1).filter((r) => (r as unknown[]).some((c) => String(c ?? '').trim() !== '')));
      setMapping(auto);
    } catch {
      setError('שגיאה בקריאת הקובץ. ודאו שזהו קובץ Excel או CSV תקין.');
    }
  }

  const mapped = useMemo(() => {
    if (rows.length === 0) return { good: [], skipped: [] as string[] };
    const good: Record<string, unknown>[] = [];
    const skipped: string[] = [];
    const cell = (row: unknown[], key: FieldKey) => (mapping[key] !== undefined ? row[mapping[key]!] : '');

    rows.forEach((row, i) => {
      const date = toDateStr(cell(row, 'date'));
      const from = String(cell(row, 'from') ?? '').trim();
      const to = String(cell(row, 'to') ?? '').trim();
      if (!date) { skipped.push(`שורה ${i + 2}: תאריך חסר או לא תקין`); return; }
      if (!from || !to) { skipped.push(`שורה ${i + 2}: חסר איסוף או יעד`); return; }
      good.push({
        date,
        time: toTimeStr(cell(row, 'time')),
        client: String(cell(row, 'client') ?? '').trim(),
        company: String(cell(row, 'company') ?? '').trim(),
        from, to,
        driver: String(cell(row, 'driver') ?? '').trim(),
        vehicleType: toVehicle(cell(row, 'vehicleType')),
        workType: String(cell(row, 'workType') ?? '').trim(),
        region: String(cell(row, 'region') ?? '').trim(),
        price: toPrice(cell(row, 'price')),
        paymentStatus: toPayment(cell(row, 'paymentStatus')),
        receiptStatus: toReceipt(cell(row, 'receiptStatus')),
        notes: String(cell(row, 'notes') ?? '').trim(),
        takenById,
      });
    });
    return { good, skipped };
  }, [rows, mapping, takenById]);

  async function runImport() {
    if (mapped.good.length === 0) return;
    setImporting(true);
    setError('');
    try {
      let created = 0;
      for (let i = 0; i < mapped.good.length; i += 400) {
        const res = await fetch('/api/jobs/batch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jobs: mapped.good.slice(i, i + 400) }),
        });
        const data = await res.json();
        if (!data.success) { setError(data.error || 'שגיאה בייבוא'); setImporting(false); return; }
        created += data.created;
      }
      setResult({ created, skipped: mapped.skipped });
      setHeaders([]); setRows([]); setMapping({});
    } catch {
      setError('שגיאת תקשורת בייבוא');
    }
    setImporting(false);
  }

  const totalPrice = mapped.good.reduce((s, j) => s + (j.price as number), 0);

  return <main className="shell">
    <header className="hero">
      <div><p className="eyebrow">מסלול CRM</p><h1>ייבוא נסיעות מאקסל</h1></div>
      <div className="actions"><button onClick={() => router.push('/')}>חזרה ליומן</button></div>
    </header>

    <section className="panel" style={{ padding: '20px' }}>
      <div className="section-head"><div><p className="eyebrow">שלב 1</p><h2>בחירת קובץ</h2></div></div>
      <p className="muted">בחרו קובץ Excel‏ (xlsx / xls) או CSV. השורה הראשונה צריכה להכיל כותרות עמודות (תאריך, לקוח, איסוף, יעד וכו׳).</p>
      <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} style={{ marginTop: '10px' }} />
      {fileName && <p className="muted" style={{ marginTop: '8px' }}>נטען: <b>{fileName}</b> · {rows.length} שורות</p>}
      {error && <p className="error" role="alert" style={{ marginTop: '10px', whiteSpace: 'pre-line' }}>{error}</p>}
    </section>

    {result && (
      <section className="panel" style={{ padding: '20px' }}>
        <div className="section-head"><div><p className="eyebrow">הייבוא הושלם</p><h2>נוספו {result.created} נסיעות ליומן 🎉</h2></div><button className="primary" onClick={() => router.push('/')}>מעבר ליומן</button></div>
        {result.skipped.length > 0 && <>
          <p className="muted"><b>{result.skipped.length} שורות דולגו:</b></p>
          <p className="muted" style={{ whiteSpace: 'pre-line', maxHeight: '200px', overflow: 'auto' }}>{result.skipped.slice(0, 50).join('\n')}</p>
        </>}
      </section>
    )}

    {headers.length > 0 && <>
      <section className="panel" style={{ padding: '20px' }}>
        <div className="section-head"><div><p className="eyebrow">שלב 2</p><h2>התאמת עמודות</h2></div></div>
        <p className="muted">בדקו שכל שדה מצביע על העמודה הנכונה בקובץ. שדות עם * הם חובה.</p>
        <div className="form-grid" style={{ marginTop: '12px' }}>
          {FIELDS.map((f) => <label key={f.key}>{f.label}{f.required ? ' *' : ''}
            <select value={mapping[f.key] ?? ''} onChange={(e) => setMapping({ ...mapping, [f.key]: e.target.value === '' ? undefined : Number(e.target.value) })}>
              <option value="">— ללא —</option>
              {headers.map((h, i) => h ? <option key={i} value={i}>{h}</option> : null)}
            </select>
          </label>)}
          <label>שיוך הנסיעות ל־
            <select value={takenById} onChange={(e) => setTakenById(e.target.value)}>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </label>
        </div>
      </section>

      <section className="panel jobs-panel">
        <div className="section-head">
          <div><p className="eyebrow">שלב 3</p><h2>תצוגה מקדימה ואישור</h2></div>
          <div className="ledger-kpis"><span>{mapped.good.length} נסיעות תקינות</span><span>{formatCurrency(totalPrice)}</span>{mapped.skipped.length > 0 && <span>{mapped.skipped.length} ידולגו</span>}</div>
        </div>
        <div className="table-wrap">
          <table style={{ minWidth: '800px' }}>
            <thead><tr><th>תאריך</th><th>שעה</th><th>לקוח / חברה</th><th>מסלול</th><th>מחיר</th><th>תשלום</th></tr></thead>
            <tbody>
              {mapped.good.slice(0, 8).map((j, i) => <tr key={i}>
                <td>{String(j.date)}</td><td>{String(j.time)}</td>
                <td><b>{String(j.client) || '—'}</b><small>{String(j.company)}</small></td>
                <td><b>{String(j.from)}</b><small>אל {String(j.to)}</small></td>
                <td>{formatCurrency(j.price as number)}</td><td>{String(j.paymentStatus)}</td>
              </tr>)}
              {mapped.good.length > 8 && <tr><td colSpan={6} className="empty-row">…ועוד {mapped.good.length - 8} שורות</td></tr>}
              {mapped.good.length === 0 && <tr><td colSpan={6} className="empty-row">אין שורות תקינות — בדקו את התאמת העמודות</td></tr>}
            </tbody>
          </table>
        </div>
        {mapped.skipped.length > 0 && <p className="muted" style={{ marginTop: '10px', whiteSpace: 'pre-line', maxHeight: '140px', overflow: 'auto' }}>{mapped.skipped.slice(0, 20).join('\n')}{mapped.skipped.length > 20 ? `\n…ועוד ${mapped.skipped.length - 20}` : ''}</p>}
        <button className="primary" style={{ marginTop: '14px', width: '100%', padding: '15px' }} disabled={importing || mapped.good.length === 0} onClick={runImport}>
          {importing ? 'מייבא…' : `ייבוא ${mapped.good.length} נסיעות ליומן`}
        </button>
      </section>
    </>}
  </main>;
}
