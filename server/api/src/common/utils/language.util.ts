export type AppLanguage = 'en' | 'am';

// The language comes from ?lang=en|am. If it is missing, the Accept-Language header decides.
// Anything else falls back to English.
export function resolveLanguage(explicit?: AppLanguage, acceptLanguage?: string): AppLanguage {
  if (explicit) {
    return explicit;
  }
  const first = (acceptLanguage ?? '').split(',')[0]?.trim().toLowerCase() ?? '';
  return first.startsWith('am') ? 'am' : 'en';
}

// Returns the Amharic text when Amharic is requested and exists, otherwise the English text.
export function localized(
  english: string | null,
  amharic: string | null | undefined,
  language: AppLanguage,
): string | null {
  return language === 'am' && amharic ? amharic : english;
}

