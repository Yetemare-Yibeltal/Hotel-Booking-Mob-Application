import { getStoredItem, setStoredItem } from './appStorage';

const FAVORITES_STORAGE_KEY = 'grace_hotel_favorites';

export async function getFavoriteHotelIds(): Promise<string[]> {
  try {
    const storedFavorites = await getStoredItem(FAVORITES_STORAGE_KEY);

    if (!storedFavorites) {
      return [];
    }

    const parsed: unknown = JSON.parse(storedFavorites);

    if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === 'string')) {
      return [];
    }

    return parsed;
  } catch {
    return [];
  }
}

export async function saveFavoriteHotelIds(hotelIds: string[]): Promise<void> {
  const uniqueIds = [...new Set(hotelIds)];

  await setStoredItem(FAVORITES_STORAGE_KEY, JSON.stringify(uniqueIds));
}
