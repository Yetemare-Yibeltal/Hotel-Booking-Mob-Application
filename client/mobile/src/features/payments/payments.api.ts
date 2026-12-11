import { apiRequest } from '../../services/apiClient';

import type { InitiatePaymentInput, Payment } from './payments.types';

/**
 * Initiates a payment for an authenticated customer's booking.
 *
 * Supported methods:
 * - PAY_AT_HOTEL
 * - BANK_TRANSFER
 *
 * The backend creates or reuses a pending payment.
 */
export async function initiatePayment(
  bookingReference: string,
  input: InitiatePaymentInput,
): Promise<Payment> {
  if (!bookingReference.trim()) {
    throw new Error('Booking reference is required.');
  }

  return apiRequest<Payment>(
    `/bookings/my/${encodeURIComponent(bookingReference)}/payments`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    true,
  );
}

/**
 * Retrieves all payments belonging to the authenticated
 * customer for the specified booking.
 */
export async function getMyPayments(bookingReference: string): Promise<Payment[]> {
  if (!bookingReference.trim()) {
    throw new Error('Booking reference is required.');
  }

  return apiRequest<Payment[]>(
    `/bookings/my/${encodeURIComponent(bookingReference)}/payments`,
    {},
    true,
  );
}
