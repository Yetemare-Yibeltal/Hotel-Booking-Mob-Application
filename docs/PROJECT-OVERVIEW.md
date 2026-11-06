# Project Overview – Hotel Booking Platform

## 1. What we are building

A booking and hotel-management system with three parts that share one backend:

1. **Customer mobile app** – find hotels, check real availability, book, pay, manage bookings.
2. **Hotel dashboard (web)** – rooms, prices, reservations, reception, payments, reports.
3. **Platform admin (web)** – approve hotels, monitor bookings and payments, manage users.

The platform serves many independent hotels. **Grace Hotel is one of them**, not the owner of the platform. It is used as the first pilot and as a source of real photos, but it is only a database record, never hardcoded. Every table and API is built around a `hotelId`, so adding another hotel is a data task, not a coding task, and each hotel only sees its own data.

**English and Amharic are both required in every app** (mobile, dashboard, emails, push messages and API messages).

## 2. What the supplied assets tell us

- Real photo of the Grace Hotel building (pink/white tower, blue glass centre, bilingual English/Amharic sign).
- Room photos: single, double, premium, suite, VVIP.
- A **meeting hall** photo. The older project diagram also has `/api/meeting-hall`, `meeting_hall_bookings` and `contact_messages`.
- Two architecture diagrams from an earlier version: React + Express + SQLite. This project replaces that stack with NestJS + PostgreSQL. The old diagram is **history, not the target**.

Consequences for the requirements:

- Hotels such as Grace Hotel sell **meeting halls** as well as rooms, so the model includes _bookable spaces_ (V2).
- The platform must support **English and Amharic** from day one for every user, whichever hotel they use. All visible text lives in translation files, never inside screens. See `I18N-GUIDE.md`.
- The supplied photos belong to Grace Hotel's listing. They are hotel data, not platform branding.
- Room-type names (Single, Double, Premium, Suite, VVIP) are **examples from Grace Hotel's photos**. Each hotel defines its own types.

## 3. Key decisions in this version

| Topic           | Decision                                                                                                       | Reason                                             |
| --------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Build order     | Vertical slices, MVP first                                                                                     | Beginner-friendly; a working app after every slice |
| Scope           | Every feature tagged MVP, V2 or V3                                                                             | Avoids building everything at once                 |
| Payments        | Pay-at-hotel, bank/mobile-banking transfer with proof, Chapa gateway first; direct Telebirr/CBE Birr later     | Works without waiting for merchant approvals       |
| Money           | Whole santim (1 ETB = 100 santim) stored as integers                                                           | No rounding errors                                 |
| Availability    | Per-night inventory counters locked inside a transaction, plus a database overlap constraint on assigned rooms | Prevents double booking                            |
| Background jobs | NestJS scheduler (hold expiry, reminders)                                                                      | Redis and BullMQ postponed until needed            |
| Maps            | Hotel map and "open directions in Maps app" first                                                              | Embedded Google Maps needs a billing-enabled key   |
| Languages       | English and Amharic in all apps and messages; hotel descriptions stored in both languages                      | Required for all hotels and customers              |
| Pilot data      | Grace Hotel plus two clearly labelled DEMO hotels in seed data                                                 | Proves multi-hotel isolation from the start        |
| Phone           | Ethiopian phone numbers (+251) accepted at registration                                                        | Many customers use phone more than email           |

## 4. Questions every hotel must answer (Grace Hotel first)

1. Real room types, room count per type, floors and room numbers.
2. Real nightly prices, weekend and seasonal prices.
3. Taxes and service charges that must appear on invoices (confirm with the hotel accountant).
4. Cancellation and refund policy, check-in and check-out times.
5. Which bank accounts and wallets receive money (bank, account name, Telebirr/CBE Birr merchant status).
6. Does the hotel allow pay-at-hotel, and is a deposit required?
7. Meeting hall: capacity, hourly or daily price, equipment.
8. Who will be owner, manager and receptionist accounts?
9. Written permission to publish photos, logo and listing.
10. Hotel name, description, policies and room type names in **both English and Amharic** (or permission for us to arrange translation, checked by a native Amharic speaker).

## 5. Accounts and credentials needed (none are created yet)

| Service                                     | Purpose                          | When     |
| ------------------------------------------- | -------------------------------- | -------- |
| GitHub                                      | Code and pull requests           | Phase 2  |
| Expo (EAS)                                  | Cloud builds, push notifications | Phase 6  |
| Cloudinary (free tier)                      | Photos                           | Phase 5  |
| Email sender (SMTP or similar)              | Verification and receipts        | Phase 4  |
| Chapa (sandbox, then live)                  | Online payments                  | Phase 9  |
| SMS provider (Ethiopian coverage to verify) | Phone OTP                        | V2       |
| Google Play developer account               | Android release                  | Phase 14 |
| Apple Developer Program                     | iOS release                      | Phase 14 |
| Hosting (API, database, dashboard)          | Production                       | Phase 14 |

Store fees and provider terms change; verify current prices before paying.

## 6. Risks

- **Double booking** – solved at database level, tested with concurrent requests.
- **Fake payment proof** – manual transfers are never auto-confirmed; reception or accountant verifies.
- **Scope growth** – anything not tagged MVP waits.
- **Provider approval delays** – MVP must work without any gateway.
- **Beginner learning curve** – roadmap teaches one concept per slice.
