import { PrismaClient, Role, VehicleType, PaymentStatus, ReceiptStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash('admin123', 10);
  const workerPassword = await bcrypt.hash('worker123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@maslul.co.il' },
    update: {},
    create: {
      name: 'מנהל',
      email: 'admin@maslul.co.il',
      password: adminPassword,
      role: Role.ADMIN,
    },
  });

  const ayala = await prisma.user.upsert({
    where: { email: 'ayala@maslul.co.il' },
    update: {},
    create: {
      name: 'איילה',
      email: 'ayala@maslul.co.il',
      password: workerPassword,
      role: Role.WORKER,
    },
  });

  const gad = await prisma.user.upsert({
    where: { email: 'gad@maslul.co.il' },
    update: {},
    create: {
      name: 'גד',
      email: 'gad@maslul.co.il',
      password: workerPassword,
      role: Role.WORKER,
    },
  });

  const existingJobs = await prisma.job.count();
  if (existingJobs === 0) {
    await prisma.job.createMany({
      data: [
        {
          date: '2026-05-10', time: '07:30', vehicleType: VehicleType.SEVEN_SEATER,
          workType: 'הסעה לשדה תעופה', driver: 'סמיר', client: 'רחל גרין',
          company: 'גרין אירועים בע״מ', from: 'נתב״ג טרמינל 3', to: 'תל אביב מרכז',
          region: 'מרכז', price: 145, paymentStatus: PaymentStatus.PAID,
          receiptStatus: ReceiptStatus.SENT, notes: 'איסוף מאולם מקבלי הפנים, נדרש כיסא ילד.',
          takenById: ayala.id,
        },
        {
          date: '2026-05-10', time: '11:00', vehicleType: VehicleType.VAN,
          workType: 'שליחות / הובלה קלה', driver: 'מוחמד', client: 'יוסי לוי',
          company: 'מטבחי לוי', from: 'אזור תעשייה חולון', to: 'מודיעין לוגיסטיקה',
          region: 'מרכז', price: 320, paymentStatus: PaymentStatus.INVOICE,
          receiptStatus: ReceiptStatus.NOT_SENT, notes: 'נדרשים שני אנשים בפריקה.',
          takenById: gad.id,
        },
        {
          date: '2026-05-11', time: '15:45', vehicleType: VehicleType.FIVE_SEATER,
          workType: 'איסוף מנהלים', driver: 'איברהים', client: 'נדיה כהן',
          company: 'כהן ושות׳', from: 'תחנת רכבת סבידור מרכז', to: 'נתב״ג טרמינל 3',
          region: 'מרכז', price: 175, paymentStatus: PaymentStatus.DEPOSIT,
          receiptStatus: ReceiptStatus.PRINTED, notes: 'הלקוחה מעדיפה עדכונים בוואטסאפ.',
          takenById: ayala.id,
        },
        {
          date: '2026-04-29', time: '06:00', vehicleType: VehicleType.TRUCK,
          workType: 'הובלת משטחים', driver: 'כרים', client: 'מוקד תפעול',
          company: 'נורת׳ליין שילוח', from: 'נמל חיפה', to: 'באר שבע מרכז',
          region: 'דרום', price: 920, paymentStatus: PaymentStatus.PAID,
          receiptStatus: ReceiptStatus.SENT, notes: 'רמפה הידראולית מאושרת.',
          takenById: gad.id,
        },
        {
          date: '2026-01-18', time: '13:15', vehicleType: VehicleType.VAN,
          workType: 'העברת ציוד משרד', driver: 'מוחמד', client: 'מנהלת משרד',
          company: 'סיטי סטודיו', from: 'רמת החייל', to: 'נמל אשדוד',
          region: 'דרום', price: 480, paymentStatus: PaymentStatus.PAID,
          receiptStatus: ReceiptStatus.SENT, notes: 'שמיכות וראצ׳טים ברכב.',
          takenById: ayala.id,
        },
      ],
    });
  }

  console.log('Seed complete:', { admin: admin.email, ayala: ayala.email, gad: gad.email });
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
