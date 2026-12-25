import * as SecureStore from 'expo-secure-store';

export type AppLanguage = 'en' | 'am';

const LANGUAGE_STORAGE_KEY = 'hotel_app_language';

export async function getSavedLanguage(): Promise<AppLanguage> {
  try {
    const savedLanguage = await SecureStore.getItemAsync(LANGUAGE_STORAGE_KEY);

    return savedLanguage === 'am' ? 'am' : 'en';
  } catch {
    return 'en';
  }
}

export async function saveLanguage(language: AppLanguage): Promise<void> {
  await SecureStore.setItemAsync(LANGUAGE_STORAGE_KEY, language);
}
