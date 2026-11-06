# Language Guide – English and Amharic

("i18n" is short for "internationalisation", meaning building software so it can speak several languages.)

The platform supports **English (`en`)** and **Amharic (`am`)** everywhere: mobile app, dashboard, emails, push notifications and API messages. This is a core requirement, not a later extra. It is far cheaper to build it in from the first screen than to add it afterwards.

## 1. The three kinds of text

| Kind               | Example                                                    | Where it lives                                                                          | Who writes it                 |
| ------------------ | ---------------------------------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------- |
| A. App text        | "Search hotels", "Confirm booking"                         | Translation files in each app: `locales/en/*.json`, `locales/am/*.json`                 | Developers and translators    |
| B. System messages | "Room no longer available", "Wrong password"               | The API sends a stable **error code**; each app shows the translated text for that code | Developers and translators    |
| C. Hotel content   | Hotel description, room type name, policies, amenity names | Database, stored in both languages                                                      | Hotel staff, in the dashboard |

Keep the three kinds separate. Never mix them.

## 2. Rules for developers

1. **No visible text inside screens or components.** Write `t("booking.confirm")`, never `"Confirm booking"`.
2. **Same key in both languages.** If `locales/en/booking.json` has a key, `locales/am/booking.json` must have it too.
3. **Keys describe meaning**, not the English words: `booking.confirmButton`, not `booking.confirmBooking`.
4. **Do not build sentences by joining pieces.** Use placeholders: `"nightsCount": "{{count}} nights"`. Amharic word order differs from English.
5. **Never fix a width in pixels** for text containers. Amharic can be longer or taller than English.
6. **Never translate:** hotel names unless the hotel provides an Amharic name, bank names, account numbers, booking references, currency codes (ETB).
7. **Fallback:** if an Amharic text is missing, show English. Never show an empty space or a raw key.
8. **API errors never contain display text only.** Return `{ "code": "ROOM_NOT_AVAILABLE", ... }`. The app translates by code. The API may also include a message in the request language.

## 3. How the language is chosen

1. First launch: use the phone's language if it is Amharic, otherwise English.
2. The user can change it in **Settings → Language** at any time.
3. The choice is saved on the phone and on the user's profile (`users.preferred_language`).
4. The app sends it with every request (`Accept-Language: am`), so the API replies in the same language.
5. Emails and push notifications use the saved profile language, not the request header, because they are sent later.

Guests who are not logged in use the phone setting.

## 4. Hotel content in two languages

Fields such as `name`, `description`, `policies`, room type names and amenity names are stored like this:

```json
{ "en": "Deluxe Room", "am": "ዴሉክስ ክፍል" }
```

- The dashboard shows two input boxes (English and Amharic) for each field.
- English is required. Amharic is strongly recommended and may be added later.
- The API returns only the language requested, using English as fallback, so the app receives a plain text value.

## 5. Look and feel

- **Font:** use a font that supports Ethiopic script (for example Noto Sans Ethiopic, or the system font if it displays Amharic well). Test on a real Android and a real iPhone.
- **Numbers:** show digits in the usual Western form (0-9) with the ETB currency. Do not switch to Ge'ez numerals.
- **Dates:** stored in UTC, shown in the Gregorian calendar. An Ethiopian calendar option is a later feature.
- **Plurals:** use the translation library's plural support instead of adding "s" in code.
- **Layout:** test every screen in both languages for cut-off text.

## 6. Libraries (decided in Phase 6)

| Part      | Library                                         | Purpose                                     |
| --------- | ----------------------------------------------- | ------------------------------------------- |
| Mobile    | `i18next`, `react-i18next`, `expo-localization` | Translations and reading the phone language |
| Dashboard | `i18next`, `react-i18next` (or `next-intl`)     | Translations                                |
| API       | `nestjs-i18n`                                   | Translated messages, emails, notifications  |

## 7. Folders

```
client/mobile/src/i18n/            setup code
client/mobile/src/locales/en/      English files (common, auth, hotels, ...)
client/mobile/src/locales/am/      Amharic files (same names)
client/admin/src/i18n/ and locales/en, locales/am     same idea
server/api/src/i18n/en, am/        messages, errors, notifications, emails
server/api/src/integrations/email/templates/en, am/   email templates
```

## 8. Adding or changing text

1. Add the key and English text in `locales/en/<file>.json`.
2. Add the same key in `locales/am/<file>.json`. If no translation is ready, copy the English text and add the key to `docs/TRANSLATION-TODO.md` (create it when first needed).
3. Use the key in the screen.
4. Switch the app to Amharic and look at the screen.

## 9. Quality checks

- A native Amharic speaker reviews all Amharic text before any public release. Machine or developer translations are drafts only.
- A script compares `en` and `am` key lists and fails the build if a key is missing in either (added in Phase 6).
- Every screen is opened once in each language before a pull request is merged.
- Booking, payment and cancellation messages get extra review because mistakes cost customers money.

## 10. What to do first (Phase 6)

1. Install the libraries.
2. Create the language setup code and the language store.
3. Build the language switch screen before any other screen.
4. Build the login screen using translation keys only, in both languages, as the pattern for every later screen.
