# Master Specification – Multi-Hotel Booking Platform

Version 2 (reorganised for a beginner team and real deployment).
Every requirement carries a tag:

- **[MVP]** needed for the first pilot (Grace Hotel plus demo hotels)
- **[V2]** built after the pilot works
- **[V3]** future growth

Nothing from version 1 was deleted; items were re-tagged and some details moved to other documents.

---

## 1. Mission

Build a secure, maintainable, production-oriented platform where customers find hotels, check real availability, book, pay and manage stays, and where hotels run their daily operations. Grace Hotel is one of the participating hotels; the design supports many hotels with isolated data and no hotel-specific code.

Working rules: build phase by phase, inspect files before editing, never fake critical features (auth, availability, bookings, payments), never invent hotel facts (address, prices, rooms, phone, policies, bank accounts), and report what was done and tested after every phase.

## 2. Fixed technology decisions

| Area                   | Choice                                                               |
| ---------------------- | -------------------------------------------------------------------- |
| Mobile                 | React Native, Expo, TypeScript, Expo Router                          |
| Mobile state/forms     | Zustand, TanStack Query, React Hook Form, Zod, Axios                 |
| Mobile device features | SecureStore, Location, Notifications, ImagePicker                    |
| Backend                | Node.js, NestJS, TypeScript, REST `/api/v1`, Swagger                 |
| Database               | PostgreSQL, Prisma                                                   |
| Admin                  | Next.js (App Router), Tailwind, TanStack Query, React Hook Form, Zod |
| Passwords              | Argon2id (or bcrypt)                                                 |
| Images                 | Cloudinary or equivalent                                             |
| Tests                  | Jest, integration and E2E tests                                      |
| Local infra            | Docker Compose                                                       |
| CI                     | GitHub Actions                                                       |
| Background jobs        | NestJS scheduler **[MVP]**; Redis + BullMQ only if needed **[V2]**   |

Changing a technology requires written explanation and team approval.

## 3. Roles and access

| Role                  | Scope          | Key abilities                                                                           |
| --------------------- | -------------- | --------------------------------------------------------------------------------------- |
| CUSTOMER              | Own data       | Browse, book, pay, cancel, favorites, reviews, support                                  |
| HOTEL_OWNER           | Own hotel(s)   | Everything for the hotel, staff, payment settings                                       |
| HOTEL_MANAGER         | Assigned hotel | Rooms, prices, reservations, reports, staff if permitted                                |
| RECEPTIONIST          | Assigned hotel | Arrivals, room assignment, check-in/out, record payments, verify transfers if permitted |
| ACCOUNTANT **[V2]**   | Assigned hotel | Payments, refunds, invoices, reports                                                    |
| HOUSEKEEPING **[V2]** | Assigned hotel | Room cleaning status                                                                    |
| PLATFORM_ADMIN        | Whole platform | Approve/suspend hotels, users, platform reports, audit logs                             |

All permissions are enforced by the backend. Frontend checks only hide buttons.

Isolation rules: a customer can never open another customer's booking; staff can never open another hotel's data; an owner has no platform-admin functions. Every hotel-owned record carries `hotelId`, and every query and write checks membership. PostgreSQL Row-Level Security is evaluated as extra protection **[V2]**.

## 4. Hotel onboarding

Statuses: `DRAFT`, `PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `SUSPENDED`, `ACTIVE`, `INACTIVE`.

1. Owner registers. 2. Owner submits hotel info and verification documents. 3. Admin approves or rejects with reason. 4. Owner completes profile, rooms, prices, policies. 5. Owner publishes. 6. Only approved, published hotels appear to customers. A suspended hotel accepts no new bookings.

**[MVP]** Hotels are created by seed script (Grace Hotel and demo hotels) and approved by the admin account, and hotel owners can apply through the dashboard. Open public self-registration is **[V3]**.

## 5. Functional modules

### 5.1 Authentication and accounts

- [MVP] Register (email and/or Ethiopian phone), login, logout, hashed passwords, access + rotating refresh tokens, session revocation, login attempt limits, rate limiting, profile, password change, password reset by email.
- [MVP] Email verification.
- [V2] Phone OTP verification (SMS provider with Ethiopian coverage to be verified), device/session list, account deletion request workflow.
- Tokens on mobile live in Expo SecureStore only.

### 5.2 Hotel discovery

- [MVP] Hotel list, search by name/location, sort by price/rating, hotel details (photos, description, address, map, contact, facilities, policies, check-in/out times).
- [MVP] Only approved and published hotels are public.
- [V2] Featured, recommended, popular, recently added, filter by facilities and price, nearby hotels.

### 5.3 Room types and physical rooms

- Room type (what customers choose) and physical room (what staff assign) are separate entities.
- Room type: name, description, base price, adults, children, total capacity, beds, bathroom, size, amenities, photos, active flag.
- Physical room: number, hotel, room type, floor, status, maintenance flag.
- Room statuses: `AVAILABLE`, `OCCUPIED`, `RESERVED`, `CLEANING`, `MAINTENANCE`, `OUT_OF_SERVICE`.
- Room numbers are never shown publicly.
- Every hotel defines its own room types. Example names from Grace Hotel's photos (PLACEHOLDER, to be confirmed by that hotel): Single, Double, Premium, Suite, VVIP.

### 5.4 Photos and amenities

- [MVP] Upload, delete, set primary, order, optimise, store URL + metadata only.
- [MVP] Amenities are database rows, not hardcoded.
- File type and size limits enforced on the server.

### 5.5 Availability search **[MVP, critical]**

Inputs: hotel/location, check-in, check-out, adults, children, rooms, room type, price, amenities.
Availability is calculated by the backend from confirmed bookings, active holds, maintenance, out-of-service rooms, assignments, inventory and capacity.
Date rule: check-in inclusive, check-out exclusive (10 Nov → 13 Nov = 3 nights).

### 5.6 Pricing **[MVP core, rest V2]**

- [MVP] Base nightly price, weekend price, date-range (seasonal) price, tax, service charge, extra guest charge, deposit rule, cancellation fee rule.
- [V2] Discounts, promotions, coupons.
- Currency stored explicitly (ETB; USD where supported). Money stored as integer minor units (santim). No floating-point money.
- Price breakdown: nightly price, nights, rooms, extra guests, taxes, service charges, discount, total, paid, balance.
- The backend recalculates and validates every price. The app's price is display only.
- Tax and service charge rates are hotel settings confirmed by the hotel accountant, not hardcoded.

### 5.7 Booking engine **[MVP, most important]**

Flow: search → pick hotel → dates/guests → availability → room type → price → guest info → review → payment method → revalidate availability → create hold → pay or apply pay-at-hotel rules → confirm → unique reference → hotel sees it → history.

Booking statuses: `PENDING`, `AWAITING_PAYMENT`, `CONFIRMED`, `CHECKED_IN`, `CHECKED_OUT`, `CANCELLED`, `EXPIRED`, `NO_SHOW`, with an explicit allowed-transition table.

A booking stores: reference, customer, hotel, dates, guests, room quantity, room types, assigned rooms, guest details, price breakdown, currency, payment status, status history, **snapshot of cancellation policy and prices**.
One booking belongs to one hotel and may contain several rooms.

**Double-booking prevention (mandatory):**

1. All allocation runs in one PostgreSQL transaction.
2. Room-type inventory uses per-night rows (`hotelId`, `roomTypeId`, `date`, `total`, `held`, `booked`) locked with `SELECT ... FOR UPDATE`.
3. Physical room assignments carry a date-range exclusion constraint (`btree_gist`) so overlaps are impossible.
4. Holds have `expiresAt`; a scheduled job and the availability query ignore expired holds.
5. Idempotency key on booking and payment creation.
6. Final availability check inside the same transaction as the insert.
7. Automated concurrency test: two customers, one last room, exactly one wins.

### 5.8 Booking history, cancellation, modification

- [MVP] Upcoming, current, completed, cancelled, expired lists with pagination; booking details; customer cancellation by policy; hotel-authorised cancellation; reasons; refund amount calculation; history.
- [V2] Booking modification (dates, room type) with price difference.

### 5.9 Payments

See `PAYMENT-FLOW.md`.

- [MVP] Pay at hotel; bank, mobile-banking and wallet transfer with proof upload and staff verification.
- [MVP/Phase 9] Chapa gateway (Telebirr, CBE Birr, banks, others as enabled on the hotel's merchant account).
- [V3] Direct Telebirr and CBE Birr merchant integrations, cards.
- Payment statuses: `INITIATED`, `PENDING`, `AUTHORIZED`, `PAID`, `PARTIALLY_PAID`, `FAILED`, `CANCELLED`, `REFUND_PENDING`, `PARTIALLY_REFUNDED`, `REFUNDED`.
- Never trust the app for payment success; verify with provider and signed webhooks; deduplicate webhooks; never store card data.
- Per-hotel payment accounts are configured in hotel settings.

### 5.10 Location and maps

- [MVP] Hotel coordinates, address, map, "open directions" in the phone's maps app, graceful behaviour when location permission is denied.
- [V2] Distance, nearby hotels, location-based discovery.

### 5.11 Favorites **[MVP]**

Save hotels and room types, stored on the server, synced across devices.

### 5.12 Customer profile **[MVP]**

Name, email, phone, photo, password change, language (English/Amharic), notification preferences, booking history, account deletion request.

### 5.13 Notifications

- [MVP] Booking confirmation, payment verified/rejected, cancellation, push (Expo) and email, device token management, duplicate protection.
- [V2] Check-in/out reminders, refund updates, hotel messages, SMS.
- Push payloads carry no private data.
- Every notification and email is sent in the customer's chosen language (English or Amharic), using translated templates.

### 5.14 Reviews **[V2]**

Verified completed stays only, one review per stay, rating validation, moderation, reporting, hotel replies, average rating calculation.

### 5.15 Support **[V2]**

Tickets, messages, status, hotel reply, escalation to platform. Hotel contact details are shown from **[MVP]**.

### 5.16 Hotel staff **[MVP basic, V2 granular]**

Invite, assign role, activate/deactivate, permissions, activity log.

### 5.17 Reception and operations **[MVP]**

Today's arrivals and departures, current guests, reservation search, reference verification, room assignment with conflict protection, check-in, check-out, record payment, outstanding balance, room status. An occupied room never becomes available because of a wrong status change.
Housekeeping and maintenance tasks **[V2]**.

### 5.18 Reports

- [MVP] Reservations count, confirmed, cancelled, occupancy, daily revenue, outstanding balance.
- [V2] Monthly revenue, refunds, average booking value, room performance, guest statistics, platform-wide reports.
- Keep separate: booking value, payments collected, unpaid balance, refunded amount. Reports respect hotel boundaries.

### 5.19 Meeting hall and event spaces **[V2]** _(new)_

Some hotels, including Grace Hotel, offer a meeting hall. Model it as a bookable space with capacity, price per hour/day, equipment, photos and its own availability by date and time; booking and payment reuse the same engine.

### 5.20 Promotions and coupons **[V2]**

Coupons, redemptions, campaigns, hotel-configured discounts.

### 5.21 Languages **[MVP]**

English and Amharic are both required in the mobile app, admin dashboard, and API messages (emails, push notifications, errors).

- Three kinds of text are handled differently: (1) app screen text lives in translation files (`locales/en`, `locales/am`); (2) API errors return a stable error code that each app translates; (3) hotel-entered content (name, description, policies, room type names, amenity names) is stored in the database in both languages.
- English is the fallback when an Amharic text is missing.
- A user's language is saved on their profile, so emails and push notifications use it. The first launch uses the phone's language, then the user may change it in settings.
- The mobile app and dashboard must display Ethiopic script correctly (a font that supports it) and allow longer text without cutting it off.
- Money is shown in ETB. Dates are stored in UTC and shown in the Gregorian calendar; an Ethiopian calendar display is **[V3]**.
- Amharic translations must be reviewed by a native speaker before release.
- Full rules: `I18N-GUIDE.md`.

## 6. Mobile application

Five tabs: Home, Explore, My Bookings, Favorites, Profile. Secondary screens use stacks. Authentication layout and protected routes.

**[MVP] screens:** splash, onboarding, welcome, register, login, forgot/reset password, verify email, home, explore/search, filters, results, hotel details, gallery, room types, room details, availability, date selection, guest selection, checkout, guest form, price summary, payment method, bank-transfer instructions with proof upload, online payment, confirmation, booking details, my bookings (upcoming/current/completed/cancelled), cancellation, favorites, profile, edit profile, change password, notification centre, notification preferences, hotel map, settings, language selection.

**[V2] screens:** reviews list, submit review, support, ticket details, privacy settings, meeting hall booking.

Reusable components: PrimaryButton, SecondaryButton, TextInput, PasswordInput, SearchBar, HotelCard, RoomCard, RoomImageGallery, PriceDisplay, RatingStars, DateRangePicker, GuestSelector, FilterBottomSheet, BookingSummary, PaymentMethodCard, StatusBadge, EmptyState, ErrorState, LoadingSkeleton, ConfirmationDialog.

Every screen handles loading, empty, error and success states, keyboard overlap and pull-to-refresh where useful. The backend is the source of truth for hotels, inventory, prices, bookings, payments, favorites and notifications.

Device features used: location, maps, push notifications, image picker, camera (optional), secure storage. The app remains usable when optional permissions are denied.

Design: premium, calm, trustworthy hospitality look; consistent colours, spacing and typography; no excessive animation; use the supplied assets (see `ASSET-MAPPING.md`; hotel photos are hotel data, not platform branding) and clearly marked placeholders where assets are missing.

## 7. Admin dashboard

One Next.js application with two separated areas, responsive on desktop, tablet and phone browsers.

**Hotel area [MVP]:** login, overview, profile, gallery, room types, physical rooms, amenities, pricing and seasonal rates, availability calendar, reservations and details, room assignment, check-in, check-out, payments with transfer verification, staff, basic reports, policies and settings.
**Hotel area [V2]:** guests, refunds, housekeeping, maintenance, reviews, advanced reports.

**Platform area [MVP]:** login, overview, hotel applications and verification, approve/reject, all hotels, suspend/reactivate.
**Platform area [V2]:** customers, platform staff and roles, all bookings, payments, refunds, revenue reports, analytics, audit logs, settings, support.

## 8. Database

PostgreSQL + Prisma, normalised, indexed, UUID keys, foreign keys, unique constraints, timestamps, soft deletion where appropriate, no destructive cascades on financial or booking history, migrations, development seeds without production credentials.

Table groups (as in version 1, unchanged):

- Identity: users, roles, permissions, role_permissions, user_roles, refresh_tokens, email_verification_tokens, password_reset_tokens, hotel_memberships
- Hotel: hotels, hotel_images, hotel_contacts, hotel_policies, hotel_settings, hotel_verification_documents, hotel_categories, hotel_facilities, hotel_facility_assignments
- Rooms: room_types, rooms, room_images, amenities, room_type_amenities, rate_plans, pricing_rules, availability_blocks
- Reservations: bookings, booking_rooms, guests, room_assignments, booking_status_history, booking_holds, booking_cancellations, booking_modifications
- Payments: payments, payment_transactions, payment_webhook_events, refunds, invoices, payment_methods
- Customer: favorites, reviews, review_images, notifications, notification_preferences, device_tokens, support_tickets, support_messages
- Operations: staff_profiles, housekeeping_tasks, maintenance_requests, room_status_history, audit_logs
- Promotions: coupons, coupon_redemptions, promotional_campaigns

**Additions in version 2:**

- `room_type_inventory` (per hotel, room type, date counters for locking)
- `hotel_payment_accounts` (bank/wallet details shown for manual transfer, per hotel)
- `payment_proofs` (transfer reference, screenshot URL, verified by, verified at, rejection reason)
- `bookable_spaces` and `space_bookings` **[V2]** for meeting halls
- `idempotency_keys`
- Hotel-entered text fields (name, description, policies, room type names, amenity names) are stored as JSONB with this shape: `{ "en": "...", "am": "..." }`. App screen text is not stored in the database; it stays in translation files.
- `users.preferred_language` (`en` or `am`)

Financial integrity: integer minor units, currency code on every money row, price breakdown stored on the booking, old bookings never recalculated from new prices.

## 9. REST API

Base `/api/v1`. Groups: auth, users, hotels, hotel-management, hotel-memberships, room-types, rooms, amenities, availability, pricing, bookings, booking-holds, guests, payments, refunds, favorites, reviews, notifications, support, staff, reception, housekeeping, maintenance, reports, uploads, platform-admin, health.

Required on all: pagination, filtering, sorting, search, DTO validation, standard error format (no stack traces), authentication, authorization, request logging, rate limiting, Swagger, correct HTTP status codes.

## 10. Security

Hashed passwords, rotating refresh tokens and revocation, RBAC plus hotel tenant checks in services and data access, input validation, XSS and CSRF protection in the dashboard, rate limiting, HTTPS, validated uploads, webhook signature checks, idempotency on money operations, audit logs, secrets only in environment variables, no `.env` committed, no secrets in `EXPO_PUBLIC_` or `NEXT_PUBLIC_` variables, minimal personal data, dependency vulnerability monitoring, backups with tested restore.

## 11. Repository structure

Monorepo named `hotel-booking-platform` with `client/mobile`, `client/admin`, `server/api`, `database`, `packages`, `docs`, `infra`, `.github/workflows`. The database folder holds Prisma schema, migrations, seeds, scripts and docs. `packages/` begins with `shared-types` only.

The folder tree and placeholder files were created in advance so the whole team sees the full plan. Empty files are filled in as their phase starts. Each app has `i18n/` (setup code) and `locales/en`, `locales/am` (translation files); the API has `src/i18n` with the same two languages.

## 12. Environment variables

Templates in `.env.example` only, placeholders only.

- Mobile: API base URL, public map configuration.
- Admin: API base URL, app URL.
- API: `NODE_ENV`, `PORT`, `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, token lifetimes, `CORS_ORIGINS`, `APPLICATION_BASE_URL`, Cloudinary, email, Chapa keys and webhook secret, SMS **[V2]**, `REDIS_URL` **[V2]**.
- `DEFAULT_LANGUAGE=en` for the API, mobile app and dashboard.
- Validate environment at startup.

## 13. Testing

Backend: registration, login, logout, refresh, authorization, tenant isolation, hotel approval, room creation, pricing, availability, booking, cancellation, payments, refunds, notifications, reception.
Database: foreign keys, unique constraints, transactions, concurrent bookings, assignment conflicts, hold expiry, financial integrity.
Mobile and dashboard: authentication, navigation, validation, discovery, filters, booking, payment, history, favorites, permissions, network errors, role restrictions, and every screen checked in both English and Amharic (no cut-off text, no missing translations).

**12 critical scenarios before production:**

1. Two customers book the last room simultaneously.
2. Customer cancels an eligible booking.
3. Provider sends the same webhook twice.
4. Online payment succeeds but the app disconnects.
5. A hold expires.
6. A hotel is suspended with future reservations.
7. Receptionist opens another hotel's booking.
8. Customer opens another customer's booking.
9. A room goes into maintenance.
10. Customer books multiple rooms.
11. Hotel changes prices after a booking exists.
12. A refund is started and later verified.

## 14. Phases

1. Analysis, SRS, architecture. 2. Repository and environment. 3. Database. 4. Backend foundation. 5. Hotel and room management. 6. Mobile foundation. 7. Discovery and search. 8. Reservation engine. 9. Payments. 10. Customer features. 11. Admin dashboard. 12. Advanced features (V2). 13. Quality assurance. 14. Production deployment. 15. First real hotel onboarding (Grace Hotel).

The detailed slice order is in `ROADMAP.md`. After each phase report: what was built, files created and changed, dependencies, database changes, tests run, build result, remaining errors, security notes, next steps. Do not call a feature finished unless it is implemented and tested.

## 15. Production

Hosting suggestion: Expo EAS (mobile builds), Vercel (dashboard), Render or equivalent (API), managed PostgreSQL, Cloudinary, Sentry. Separate development, staging, production. HTTPS, secret management, automated backups with restore test, health checks, structured logs, migration procedure, payment monitoring.

No hotel, including Grace Hotel, is published until the hotel approves its listing, real photos, prices, policies and payment configuration.

## 16. Acceptance

The platform is pilot-ready when customer registration, discovery, accurate availability and prices, booking without double-booking, at least one working payment path, cancellation rules, history, favorites, notifications and maps work; when the backend enforces roles and tenant isolation, concurrency and webhook tests pass, backups restore, and staff are trained; and when store, provider, legal and hotel acceptance checks are complete.

## 17. Git workflow

`main` is stable. Feature branches, pull requests, reviews, automated tests, formal commit messages (for example `Establish the hotel database structure`). Never overwrite a teammate's work without reading it; never commit secrets.

## 18. Change log from version 1

- Added MVP / V2 / V3 tags and a vertical-slice workflow.
- Added payment methods: bank transfer, mobile-banking transfer, wallet transfer with proof and staff verification, Chapa gateway, direct providers later.
- Added meeting hall and event space module.
- Added English and Amharic requirement, with bilingual hotel content stored in the database and translated notifications.
- Reframed Grace Hotel as one hotel among many; pilot data is Grace Hotel plus two DEMO hotels.
- Added Ethiopian phone support and per-hotel payment accounts.
- Replaced early Redis/BullMQ with the NestJS scheduler.
- Defined the concrete double-booking design.
- Clarified that hotel business facts remain placeholders until verified.
