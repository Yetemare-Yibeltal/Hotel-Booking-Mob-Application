export type BookingStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'CHECKED_OUT'
  | 'CANCELLED'
  | 'NO_SHOW';

export interface CreateBookingInput {
  roomTypeId: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
  adultCount: number;
  childCount?: number;
  specialRequests?: string;
}

export interface CancelBookingInput {
  cancellationReason?: string;
}

export interface BookingHotel {
  id: string;
  slug: string;
  name: string;
  city?: string | null;
  country?: string;
}

export interface BookingRoomType {
  id: string;
  name: string;
  basePriceMinor?: number;
  currency?: string;
}

export interface Booking {
  id: string;
  bookingReference: string;
  userId: string;
  hotelId: string;
  roomTypeId: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
  adultCount: number;
  childCount: number;
  nightlyRateMinor: number;
  totalAmountMinor: number;
  currency: string;
  status: BookingStatus;
  specialRequests: string | null;
  cancellationReason?: string | null;
  createdAt: string;
  updatedAt: string;
  hotel: BookingHotel;
  roomType: BookingRoomType;
}

export interface BookingListResponse {
  bookings: Booking[];
}

export interface BookingError {
  message: string;
}
