import { apiRequest } from './apiClient';

export type PaymentMethod = 'PAY_AT_HOTEL' | 'BANK_TRANSFER';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED';

export interface Payment {
  id: string;
  paymentReference: string;
  bookingId: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amountMinor: number;
  currency: string;
  instructions?: string | null;
  paidAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export async function initiatePayment(
  bookingReference: string,
  method: PaymentMethod,
): Promise<Payment> {
  return apiRequest<Payment>(
    `/bookings/my/${encodeURIComponent(bookingReference)}/payments`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method }),
    },
    true,
  );
}

export async function getBookingPayments(
  bookingReference: string,
): Promise<Payment[]> {
  return apiRequest<Payment[]>(
    `/bookings/my/${encodeURIComponent(bookingReference)}/payments`,
    { method: 'GET' },
    true,
  );
}
