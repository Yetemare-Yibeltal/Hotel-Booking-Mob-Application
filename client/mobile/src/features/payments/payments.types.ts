export type PaymentMethod =
  | 'PAY_AT_HOTEL'
  | 'BANK_TRANSFER'
  | 'CBE'
  | 'TELEBIRR';

export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED';

export interface Payment {
  id: string;
  paymentReference: string;
  bookingId: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amountMinor: number;
  currency: string;
  instructions: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InitiatePaymentInput {
  method: PaymentMethod;
}
