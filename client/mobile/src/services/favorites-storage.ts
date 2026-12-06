import * as SecureStore from 'expo-secure-store';

const FAVORITES_STORAGE_KEY = 'grace_hotel_favorites';

export async function getFavoriteHotelIds(): Promise<string[]> {
  try {
    const storedFavorites = await SecureStore.getItemAsync(FAVORITES_STORAGE_KEY);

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

  await SecureStore.setItemAsync(FAVORITES_STORAGE_KEY, JSON.stringify(uniqueIds));
}
