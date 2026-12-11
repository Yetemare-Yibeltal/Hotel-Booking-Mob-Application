import { useCallback, useState } from 'react';
import {
  searchHotelAvailability,
  type AvailabilitySearchInput,
  type AvailabilitySearchResponse,
} from './availability.api';

export function useHotelAvailability(hotelSlug: string) {
  const [availability, setAvailability] = useState<AvailabilitySearchResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(
    async (input: AvailabilitySearchInput) => {
      if (!hotelSlug.trim()) {
        setError('Hotel information is missing.');
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const result = await searchHotelAvailability(hotelSlug, input);
        setAvailability(result);
        return result;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to check room availability. Please try again.';

        setError(message);
        setAvailability(null);
        return undefined;
      } finally {
        setLoading(false);
      }
    },
    [hotelSlug],
  );

  const clear = useCallback(() => {
    setAvailability(null);
    setError(null);
  }, []);

  return {
    availability,
    loading,
    error,
    search,
    clear,
  };
}
