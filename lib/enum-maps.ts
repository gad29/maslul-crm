import { VehicleType, PaymentStatus, ReceiptStatus } from '@prisma/client';

export const vehicleTypeToUI: Record<VehicleType, string> = {
  FIVE_SEATER: '5-seater',
  SEVEN_SEATER: '7-seater',
  VAN: 'van',
  TRUCK: 'truck',
};

export const vehicleTypeFromUI: Record<string, VehicleType> = {
  '5-seater': VehicleType.FIVE_SEATER,
  '7-seater': VehicleType.SEVEN_SEATER,
  van: VehicleType.VAN,
  truck: VehicleType.TRUCK,
};

export const paymentStatusToUI: Record<PaymentStatus, string> = {
  UNPAID: 'unpaid',
  DEPOSIT: 'deposit',
  PAID: 'paid',
  INVOICE: 'invoice',
};

export const paymentStatusFromUI: Record<string, PaymentStatus> = {
  unpaid: PaymentStatus.UNPAID,
  deposit: PaymentStatus.DEPOSIT,
  paid: PaymentStatus.PAID,
  invoice: PaymentStatus.INVOICE,
};

export const receiptStatusToUI: Record<ReceiptStatus, string> = {
  NOT_SENT: 'not sent',
  SENT: 'sent',
  PRINTED: 'printed',
};

export const receiptStatusFromUI: Record<string, ReceiptStatus> = {
  'not sent': ReceiptStatus.NOT_SENT,
  sent: ReceiptStatus.SENT,
  printed: ReceiptStatus.PRINTED,
};

export function jobToUI(job: {
  id: string;
  date: string;
  time: string;
  vehicleType: VehicleType;
  workType: string;
  driver: string;
  client: string;
  company: string;
  from: string;
  to: string;
  region: string;
  price: unknown;
  paymentStatus: PaymentStatus;
  receiptStatus: ReceiptStatus;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
  takenById: string | null;
  takenBy?: { id: string; name: string } | null;
}) {
  return {
    id: job.id,
    date: job.date,
    time: job.time,
    vehicleType: vehicleTypeToUI[job.vehicleType],
    workType: job.workType,
    driver: job.driver,
    takenBy: job.takenBy?.name || '',
    takenById: job.takenById || '',
    client: job.client,
    company: job.company,
    from: job.from,
    to: job.to,
    region: job.region,
    price: Number(job.price),
    paymentStatus: paymentStatusToUI[job.paymentStatus],
    receiptStatus: receiptStatusToUI[job.receiptStatus],
    notes: job.notes,
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
  };
}
