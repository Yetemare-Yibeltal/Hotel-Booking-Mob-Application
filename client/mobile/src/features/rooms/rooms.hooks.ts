import { useCallback, useState } from 'react';
import type { AvailabilitySearchInput } from '../availability/availability.api';
import { getRoomSelection, searchRoomTypes } from './rooms.api';
import type { RoomAvailability, RoomSelection } from './rooms.types';

export function useRoomAvailability(hotelSlug: string) {
  const [availability, setAvailability] = useState<RoomAvailability | null>(null);

  const [selectedRoom, setSelectedRoom] = useState<RoomSelection | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(
    async (criteria: AvailabilitySearchInput) => {
      setLoading(true);
      setError(null);
      setSelectedRoom(null);

      try {
        const result = await searchRoomTypes(hotelSlug, criteria);
        setAvailability(result);
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to load room availability.';

        setError(message);
        setAvailability(null);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [hotelSlug],
  );

  const selectRoom = useCallback(
    async (roomTypeId: string, criteria: AvailabilitySearchInput) => {
      setLoading(true);
      setError(null);

      try {
        const result = await getRoomSelection(hotelSlug, roomTypeId, criteria);

        setSelectedRoom(result);
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to select this room.';

        setError(message);
        setSelectedRoom(null);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [hotelSlug],
  );

  const clear = useCallback(() => {
    setAvailability(null);
    setSelectedRoom(null);
    setError(null);
  }, []);

  return {
    availability,
    selectedRoom,
    loading,
    error,
    search,
    selectRoom,
    clear,
  };
}
