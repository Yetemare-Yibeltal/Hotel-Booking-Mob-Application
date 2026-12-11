import { searchHotelAvailability } from '../availability/availability.api';
import type { AvailabilitySearchInput } from '../availability/availability.api';
import type { RoomAvailability, RoomSelection } from './rooms.types';

/**
 * Search room types and live inventory for a hotel.
 */
export async function searchRoomTypes(
  hotelSlug: string,
  criteria: AvailabilitySearchInput,
): Promise<RoomAvailability> {
  return searchHotelAvailability(hotelSlug, criteria);
}

/**
 * Retrieve a specific room type from the live availability results.
 *
 * A room can only proceed to booking when it is available
 * for the selected dates and guest requirements.
 */
export async function getRoomSelection(
  hotelSlug: string,
  roomTypeId: string,
  criteria: AvailabilitySearchInput,
): Promise<RoomSelection> {
  if (!roomTypeId.trim()) {
    throw new Error('A room type must be selected.');
  }

  const availability = await searchHotelAvailability(hotelSlug, criteria);

  const roomType = availability.roomTypes.find((room) => room.id === roomTypeId);

  if (!roomType) {
    throw new Error('This room type is not available for the selected hotel and dates.');
  }

  if (!roomType.isAvailable) {
    throw new Error('This room type is currently unavailable for your selected requirements.');
  }

  return {
    hotelSlug,
    roomType,
    search: {
      ...criteria,
      childCount: criteria.childCount ?? 0,
    },
  };
}
