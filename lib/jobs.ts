export type VehicleType = '5-seater' | '7-seater' | 'van' | 'truck';
export type PaymentStatus = 'unpaid' | 'deposit' | 'paid' | 'invoice';
export type ReceiptStatus = 'not sent' | 'sent' | 'printed';

export type Job = {
  id: string;
  date: string;
  time: string;
  vehicleType: VehicleType;
  workType: string;
  driver: string;
  takenBy: string;
  takenById: string;
  client: string;
  company: string;
  from: string;
  to: string;
  region: string;
  price: number;
  paymentStatus: PaymentStatus;
  receiptStatus: ReceiptStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export const vehicleTypes: VehicleType[] = ['5-seater', '7-seater', 'van', 'truck'];
export const paymentStatuses: PaymentStatus[] = ['unpaid', 'deposit', 'paid', 'invoice'];
export const receiptStatuses: ReceiptStatus[] = ['not sent', 'sent', 'printed'];

export const fixedLocations = [
  'נתב״ג טרמינל 3',
  'נמל חיפה',
  'נמל אשדוד',
  'תחנת רכבת סבידור מרכז',
  'ירושלים מרכז',
  'תל אביב מרכז',
  'אזור תעשייה חולון',
  'פארק תעשייה קיסריה',
  'מודיעין לוגיסטיקה',
  'באר שבע מרכז',
  'אילת נמל',
  'רמת החייל',
];

export const emptyJob = (): Job => ({
  id: crypto.randomUUID(),
  date: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()),
  time: '09:00',
  vehicleType: '5-seater',
  workType: 'הסעה לשדה תעופה',
  driver: '',
  takenBy: '',
  takenById: '',
  client: '',
  company: '',
  from: '',
  to: '',
  region: 'מרכז',
  price: 0,
  paymentStatus: 'unpaid',
  receiptStatus: 'not sent',
  notes: '',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

export function formatCurrency(value: number) {
  return new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS' }).format(value || 0);
}

export function monthKey(date: string) {
  return date.slice(0, 7);
}

export function yearKey(date: string) {
  return date.slice(0, 4);
}
