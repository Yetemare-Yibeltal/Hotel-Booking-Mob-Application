import { apiRequest } from '../../services/apiClient';
import type { Booking, CancelBookingInput, CreateBookingInput } from './bookings.types';

export async function createBooking(
  hotelSlug: string,
  input: CreateBookingInput,
): Promise<Booking> {
  if (!hotelSlug.trim()) {
    throw new Error('Hotel information is missing.');
  }

  return apiRequest<Booking>(
    `/hotels/${encodeURIComponent(hotelSlug)}/bookings`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    true,
  );
}

export async function getMyBookings(): Promise<Booking[]> {
  return apiRequest<Booking[]>('/bookings/my', {}, true);
}

export async function getMyBooking(bookingReference: string): Promise<Booking> {
  if (!bookingReference.trim()) {
    throw new Error('Booking reference is required.');
  }

  return apiRequest<Booking>(`/bookings/my/${encodeURIComponent(bookingReference)}`, {}, true);
}

export async function cancelMyBooking(
  bookingReference: string,
  input: CancelBookingInput = {},
): Promise<Booking> {
  if (!bookingReference.trim()) {
    throw new Error('Booking reference is required.');
  }

  return apiRequest<Booking>(
    `/bookings/my/${encodeURIComponent(bookingReference)}/cancel`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
    true,
  );
}
