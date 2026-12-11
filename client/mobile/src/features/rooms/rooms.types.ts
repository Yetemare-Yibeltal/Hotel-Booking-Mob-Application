import type {
  AvailableRoomType,
  AvailabilitySearchInput,
  AvailabilitySearchResponse,
} from '../availability/availability.api';

/**
 * Room information returned by the public hotel availability API.
 */
export type RoomType = AvailableRoomType;

/**
 * Customer's selected dates, guest counts, and room quantity.
 */
export type RoomSearchCriteria = AvailabilitySearchInput;

/**
 * Complete availability response for a hotel.
 */
export type RoomAvailability = AvailabilitySearchResponse;

/**
 * Information passed from room selection to the booking flow.
 */
export interface RoomSelection {
  hotelSlug: string;
  roomType: RoomType;
  search: RoomSearchCriteria;
}

/**
 * Parameters used to identify a room type in navigation.
 */
export interface RoomRouteParams {
  roomTypeId: string;
  hotelSlug: string;
  checkInDate: string;
  checkOutDate: string;
  adultCount: string;
  childCount: string;
  numberOfRooms: string;
}
