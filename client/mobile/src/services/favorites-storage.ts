import { getStoredItem, setStoredItem } from './appStorage';

const FAVORITES_STORAGE_KEY = 'hotel_app_favorites';

export async function getSavedFavorites(): Promise<string[]> {
  try {
    const storedFavorites = await getStoredItem(FAVORITES_STORAGE_KEY);

    if (!storedFavorites) {
      return [];
    }

    const parsed: unknown = JSON.parse(storedFavorites);

    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export async function saveFavorites(ids: string[]): Promise<void> {
  const uniqueIds = [...new Set(ids)];

  await setStoredItem(FAVORITES_STORAGE_KEY, JSON.stringify(uniqueIds));
}
