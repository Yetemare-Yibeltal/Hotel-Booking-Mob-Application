import { apiRequest } from './apiClient';

export type CreateBookingInput = {
  roomTypeId: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
  adultCount: number;
  childCount: number;
  specialRequests?: string;
};

export type Booking = {
  id: string;
  bookingReference: string;
  status: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
  adultCount: number;
  childCount: number;
  totalAmountMinor: number;
  currency: string;
  hotel: {
    name: string;
    slug?: string;
    city?: string | null;
    country?: string | null;
  };
  roomType: {
    name: string;
  };
};

export async function createBooking(
  hotelSlug: string,
  input: CreateBookingInput,
): Promise<Booking> {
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
  return apiRequest<Booking[]>('/bookings/my', { method: 'GET' }, true);
}

export async function getMyBooking(reference: string): Promise<Booking> {
  return apiRequest<Booking>(
    `/bookings/my/${encodeURIComponent(reference)}`,
    { method: 'GET' },
    true,
  );
}

export async function cancelMyBooking(
  reference: string,
  cancellationReason?: string,
): Promise<Booking> {
  return apiRequest<Booking>(
    `/bookings/my/${encodeURIComponent(reference)}/cancel`,
    {
      method: 'PATCH',
      body: JSON.stringify({ cancellationReason }),
    },
    true,
  );
}
