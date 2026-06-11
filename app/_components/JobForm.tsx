'use client';

import { vehicleTypes, paymentStatuses, receiptStatuses, type Job } from '@/lib/jobs';

const vehicleLabels: Record<Job['vehicleType'], string> = { '5-seater': 'רכב 5 מקומות', '7-seater': 'רכב 7 מקומות', van: 'ואן', truck: 'משאית' };
const paymentLabels: Record<Job['paymentStatus'], string> = { unpaid: 'לא שולם', deposit: 'מקדמה', paid: 'שולם', invoice: 'חשבון לקוח' };
const receiptLabels: Record<Job['receiptStatus'], string> = { 'not sent': 'לא נשלחה', sent: 'נשלחה', printed: 'הודפסה' };

type UserOption = { id: string; name: string };

type Props = {
  draft: Job;
  setDraft: (job: Job) => void;
  onSave: () => void;
  onQueue: () => void;
  onReset: () => void;
  locationOptions: string[];
  isAdmin: boolean;
  currentUserName: string;
  users: UserOption[];
};

export default function JobForm({ draft, setDraft, onSave, onQueue, onReset, locationOptions, isAdmin, currentUserName, users }: Props) {
  const update = <K extends keyof Job>(key: K, value: Job[K]) => setDraft({ ...draft, [key]: value, updatedAt: new Date().toISOString() });
  const isEditing = draft.createdAt !== draft.updatedAt;

  return <section className="panel job-form">
    <div className="section-head"><div><p className="eyebrow">רישום נסיעה</p><h2>{isEditing ? 'עריכת נסיעה' : 'הוספה / עריכת נסיעה'}</h2></div><button type="button" onClick={onReset}>נסיעה חדשה</button></div>
    <div className="form-grid">
      <label>תאריך<input type="date" value={draft.date} onChange={(e) => update('date', e.target.value)} /></label>
      <label>שעה<input type="time" value={draft.time} onChange={(e) => update('time', e.target.value)} /></label>
      <label>רכב<select value={draft.vehicleType} onChange={(e) => update('vehicleType', e.target.value as Job['vehicleType'])}>{vehicleTypes.map((v) => <option key={v} value={v}>{vehicleLabels[v]}</option>)}</select></label>
      <label>סוג עבודה<input value={draft.workType} onChange={(e) => update('workType', e.target.value)} placeholder="הסעה לשדה, הובלה, שליחות…" /></label>
      <label>נהג<input value={draft.driver} onChange={(e) => update('driver', e.target.value)} placeholder="שם נהג" /></label>
      {isAdmin ? (
        <label>נלקח ע״י
          <select value={draft.takenById || ''} onChange={(e) => setDraft({ ...draft, takenById: e.target.value, takenBy: users.find((u) => u.id === e.target.value)?.name || '', updatedAt: new Date().toISOString() })}>
            <option value="">— בחר מוקדן —</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </label>
      ) : (
        <label>נלקח ע״י<input value={currentUserName} readOnly disabled /></label>
      )}
      <label>לקוח<input value={draft.client} onChange={(e) => update('client', e.target.value)} placeholder="שם לקוח / נוסע" /></label>
      <label>חברה<input value={draft.company} onChange={(e) => update('company', e.target.value)} placeholder="חברה / חשבון לקוח" /></label>
      <label>מקום איסוף<input list="locations" value={draft.from} onChange={(e) => update('from', e.target.value)} placeholder="כתובת איסוף" /></label>
      <label>יעד הורדה<input list="locations" value={draft.to} onChange={(e) => update('to', e.target.value)} placeholder="כתובת יעד" /></label>
      <label>אזור<input value={draft.region} onChange={(e) => update('region', e.target.value)} placeholder="מרכז, דרום, צפון…" /></label>
      <label>מחיר נסיעה<input type="number" min="0" step="0.01" value={draft.price} onChange={(e) => update('price', Number(e.target.value))} /></label>
      <label>סטטוס תשלום<select value={draft.paymentStatus} onChange={(e) => update('paymentStatus', e.target.value as Job['paymentStatus'])}>{paymentStatuses.map((v) => <option key={v} value={v}>{paymentLabels[v]}</option>)}</select></label>
      <label>סטטוס קבלה<select value={draft.receiptStatus} onChange={(e) => update('receiptStatus', e.target.value as Job['receiptStatus'])}>{receiptStatuses.map((v) => <option key={v} value={v}>{receiptLabels[v]}</option>)}</select></label>
      <label className="wide">הערות<textarea value={draft.notes} onChange={(e) => update('notes', e.target.value)} placeholder="הנחיות מיוחדות, מספר הזמנה, מספר נוסעים…" /></label>
      <datalist id="locations">{locationOptions.map((loc) => <option value={loc} key={loc} />)}</datalist>
    </div>
    <div className="form-actions">
      <button className="primary" type="button" onClick={onSave}>שמירת נסיעה</button>
      <button type="button" onClick={onQueue} title="הוספה לרשימה ושמירת כמה נסיעות בבת אחת">+ הוספה לרשימה</button>
    </div>
  </section>;
}
