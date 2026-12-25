import enCommon from '../locales/en/common.json';
import enAuth from '../locales/en/auth.json';
import enBooking from '../locales/en/booking.json';
import enHotels from '../locales/en/hotels.json';
import enErrors from '../locales/en/errors.json';
import enPayments from '../locales/en/payments.json';
import enProfile from '../locales/en/profile.json';
import enRooms from '../locales/en/rooms.json';
import enSearch from '../locales/en/search.json';
import enSettings from '../locales/en/settings.json';
import enNotifications from '../locales/en/notifications.json';
import enReviews from '../locales/en/reviews.json';
import enSupport from '../locales/en/support.json';

import amCommon from '../locales/am/common.json';
import amAuth from '../locales/am/auth.json';
import amBooking from '../locales/am/booking.json';
import amHotels from '../locales/am/hotels.json';
import amErrors from '../locales/am/errors.json';
import amPayments from '../locales/am/payments.json';
import amProfile from '../locales/am/profile.json';
import amRooms from '../locales/am/rooms.json';
import amSearch from '../locales/am/search.json';
import amSettings from '../locales/am/settings.json';
import amNotifications from '../locales/am/notifications.json';
import amReviews from '../locales/am/reviews.json';
import amSupport from '../locales/am/support.json';

import type { AppLanguage } from '../store/languageStore';

const dictionaries = {
  en: {
    common: enCommon,
    auth: enAuth,
    booking: enBooking,
    hotels: enHotels,
    errors: enErrors,
    payments: enPayments,
    profile: enProfile,
    rooms: enRooms,
    search: enSearch,
    settings: enSettings,
    notifications: enNotifications,
    reviews: enReviews,
    support: enSupport,
  },
  am: {
    common: amCommon,
    auth: amAuth,
    booking: amBooking,
    hotels: amHotels,
    errors: amErrors,
    payments: amPayments,
    profile: amProfile,
    rooms: amRooms,
    search: amSearch,
    settings: amSettings,
    notifications: amNotifications,
    reviews: amReviews,
    support: amSupport,
  },
} as const;

type TranslationParams = Record<string, string | number>;

function resolveKey(dictionary: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((current, part) => {
    if (current && typeof current === 'object' && part in current) {
      return (current as Record<string, unknown>)[part];
    }

    return undefined;
  }, dictionary);
}

export function translate(language: AppLanguage, key: string, params?: TranslationParams): string {
  const translation = resolveKey(dictionaries[language], key) ?? resolveKey(dictionaries.en, key);

  if (typeof translation !== 'string') {
    return key;
  }

  if (!params) {
    return translation;
  }

  return translation.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, parameter: string) =>
    params[parameter] !== undefined ? String(params[parameter]) : match,
  );
}

export const supportedLanguages: AppLanguage[] = ['en', 'am'];
