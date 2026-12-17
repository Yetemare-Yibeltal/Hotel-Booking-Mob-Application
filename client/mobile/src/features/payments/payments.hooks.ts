import { useCallback, useState } from 'react';

import { getMyPayments, initiatePayment } from './payments.api';

import type { InitiatePaymentInput, Payment } from './payments.types';

export interface UsePaymentsResult {
  payments: Payment[];
  loading: boolean;
  submitting: boolean;
  error: string | null;
  fetchPayments: () => Promise<void>;
  addPayment: (input: InitiatePaymentInput) => Promise<Payment>;
  refreshPayments: () => Promise<void>;
  clearError: () => void;
}

export function usePayments(bookingReference: string): UsePaymentsResult {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPayments = useCallback(async (): Promise<void> => {
    if (!bookingReference.trim()) {
      setPayments([]);
      setError('Booking reference is required.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await getMyPayments(bookingReference);
      setPayments(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load payment information.';

      setError(message);
    } finally {
      setLoading(false);
    }
  }, [bookingReference]);

  const addPayment = useCallback(
    async (input: InitiatePaymentInput): Promise<Payment> => {
      if (!bookingReference.trim()) {
        throw new Error('Booking reference is required.');
      }

      setSubmitting(true);
      setError(null);

      try {
        const payment = await initiatePayment(bookingReference, input);

        setPayments((currentPayments) => {
          const existingIndex = currentPayments.findIndex((item) => item.id === payment.id);

          if (existingIndex === -1) {
            return [payment, ...currentPayments];
          }

          return currentPayments.map((item) => (item.id === payment.id ? payment : item));
        });

        // Reload the complete history so cancelled and pending statuses stay synchronized.
        await fetchPayments();

        return payment;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to initiate payment.';

        setError(message);
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [bookingReference, fetchPayments],
  );

  const refreshPayments = useCallback(async (): Promise<void> => {
    await fetchPayments();
  }, [fetchPayments]);

  const clearError = useCallback((): void => {
    setError(null);
  }, []);

  return {
    payments,
    loading,
    submitting,
    error,
    fetchPayments,
    addPayment,
    refreshPayments,
    clearError,
  };
}
