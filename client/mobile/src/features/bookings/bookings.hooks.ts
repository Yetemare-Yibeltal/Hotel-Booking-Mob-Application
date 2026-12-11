import { useCallback, useState } from 'react';
import { cancelMyBooking, createBooking, getMyBooking, getMyBookings } from './bookings.api';
import type { Booking, CancelBookingInput, CreateBookingInput } from './bookings.types';

export function useBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await getMyBookings();
      setBookings(result);
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load your bookings.';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const addBooking = useCallback(async (hotelSlug: string, input: CreateBookingInput) => {
    setLoading(true);
    setError(null);

    try {
      const result = await createBooking(hotelSlug, input);

      setBookings((current) => [result, ...current.filter((booking) => booking.id !== result.id)]);

      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to create your booking.';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const cancelBooking = useCallback(
    async (bookingReference: string, input: CancelBookingInput = {}) => {
      setLoading(true);
      setError(null);

      try {
        const result = await cancelMyBooking(bookingReference, input);

        setBookings((current) =>
          current.map((booking) =>
            booking.bookingReference === bookingReference ? result : booking,
          ),
        );

        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to cancel this booking.';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    bookings,
    loading,
    error,
    fetchBookings,
    addBooking,
    cancelBooking,
    clearError,
  };
}

export function useBookingDetails(bookingReference: string) {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBooking = useCallback(async () => {
    if (!bookingReference.trim()) {
      setError('Booking reference is required.');
      return null;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await getMyBooking(bookingReference);
      setBooking(result);
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load booking details.';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [bookingReference]);

  const clearBooking = useCallback(() => {
    setBooking(null);
    setError(null);
  }, []);

  return {
    booking,
    loading,
    error,
    fetchBooking,
    clearBooking,
  };
}
