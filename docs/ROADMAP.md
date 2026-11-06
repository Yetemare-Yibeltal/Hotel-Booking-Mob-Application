# Roadmap – Build Order for a Beginner Team

## How to work

Build **vertical slices**. One slice = database table → API endpoint → screen → test. After every slice something visibly works on your phone.

For every slice:

1. Create a branch (`slice-03-hotel-list`).
2. Build the smallest working version.
3. Test it on a real phone with Expo Go.
4. Open a pull request, get one review, merge.

Never start the next slice while the current one is broken on `main`.

## Stage 0 – Prepare (before coding)

- Install Node.js LTS, Git, VS Code, Docker Desktop, Expo Go.
- Create the GitHub repository and invite teammates. **(Done: `hotel-booking-platform` with the full folder structure is on GitHub.)**
- Collect Grace Hotel answers (see PROJECT-OVERVIEW section 4).
- Learn only these basics first: TypeScript types, React components and props, what a REST endpoint is, what a SQL table is.

**Done when:** everyone can clone the repo and run `node --version` and `docker --version`.

## Stage 1 – Foundations (Phases 1-4)

| Slice                                                                         | Result                 |
| ----------------------------------------------------------------------------- | ---------------------- |
| 1.1 Root `package.json`, workspaces, lint, formatting (folders already exist) | Project installs       |
| 1.2 Docker PostgreSQL + Prisma connected                                      | Empty database runs    |
| 1.3 Core schema: users, roles, hotels, room types, rooms                      | First migration        |
| 1.4 NestJS app + health endpoint + Swagger page                               | `/api/v1/health` works |
| 1.5 Register, login, refresh, logout                                          | Tokens work in Swagger |
| 1.6 Role guards + hotel membership guard                                      | Wrong hotel gets 403   |

## Stage 2 – Hotel data (Phase 5)

| Slice                                                        | Result                           |
| ------------------------------------------------------------ | -------------------------------- |
| 2.1 Seed 3 demo hotels (Grace Hotel is one) + room types     | Data in database                 |
| 2.2 Hotel and room type endpoints (public read, owner write) | Swagger works                    |
| 2.3 Photo upload to Cloudinary                               | Images attach to hotel/room type |
| 2.4 Amenities, pricing rules, availability blocks            | Rules stored                     |

## Stage 3 – Mobile foundation (Phase 6)

| Slice                                                                              | Result                                              |
| ---------------------------------------------------------------------------------- | --------------------------------------------------- |
| 3.1 Expo app, Expo Router, theme colors, fonts (including an Ethiopic-script font) | App opens on phone, Amharic text displays correctly |
| 3.2 Reusable Button, Input, Card, StatusBadge                                      | Component preview screen                            |
| 3.3 Login and register screens connected to API                                    | Real login                                          |
| 3.4 Secure token storage + auto refresh                                            | Stay logged in                                      |
| 3.5 English/Amharic translation setup (all screens built from now on use it)       | Language switch                                     |

## Stage 4 – Discovery (Phase 7)

| Slice                                                  | Result                      |
| ------------------------------------------------------ | --------------------------- |
| 4.1 Home + hotel list from API                         | Real data on screen         |
| 4.2 Hotel details + gallery                            | Photos load                 |
| 4.3 Room types + room details                          | Prices shown from API       |
| 4.4 Search by date and guests; availability API        | Only available rooms listed |
| 4.5 Map screen + open directions + permission handling | Works if GPS denied         |

## Stage 5 – Booking engine (Phase 8) – hardest stage

| Slice                                                    | Result                        |
| -------------------------------------------------------- | ----------------------------- |
| 5.1 Price calculator with unit tests                     | Totals match hand calculation |
| 5.2 Inventory per night + hold creation in a transaction | Hold reduces availability     |
| 5.3 Hold expiry job                                      | Expired holds free rooms      |
| 5.4 Create booking with idempotency key                  | Retry creates one booking     |
| 5.5 Concurrency test: 2 customers, last room             | Exactly one succeeds          |
| 5.6 Checkout screens + confirmation + booking history    | Full customer flow            |
| 5.7 Cancellation with policy snapshot                    | Refund amount calculated      |

## Stage 6 – Payments (Phase 9)

| Slice                                            | Result                           |
| ------------------------------------------------ | -------------------------------- |
| 6.1 Payment tables + provider adapter interface  | Compiles                         |
| 6.2 Pay-at-hotel                                 | Booking confirms by rule         |
| 6.3 Manual transfer: upload proof + staff verify | Dashboard API verify             |
| 6.4 Chapa sandbox adapter + webhook + verify     | Sandbox payment confirms booking |
| 6.5 Duplicate webhook and wrong-amount tests     | Pass                             |
| 6.6 Receipts                                     | Receipt generated                |

## Stage 7 – Hotel dashboard (Phase 11)

Login → hotel overview → rooms and prices → reservations → reception (arrivals, check-in, check-out) → payment verification → basic report → platform admin hotel approval.

## Stage 8 – Customer extras (Phase 10) and V2 features

Profile and photo, favorites, push notifications, reviews, support tickets, meeting hall booking, housekeeping, coupons, advanced reports.

## Stage 9 – Quality and launch (Phases 13-15)

Run the 12 critical scenarios from the master spec, security review, backups and restore test, production deploy, Android and iOS builds, Grace Hotel data entry, staff training, pilot with real bookings.

## Suggested team split (adapt to size)

| Person | Focus                            |
| ------ | -------------------------------- |
| A      | Database, auth, booking engine   |
| B      | Mobile app                       |
| C      | Admin dashboard                  |
| D      | Payments, testing, documentation |

Rotate a code review partner each week so everyone sees all parts.

## Learning tips

- Use Swagger to test the API before building a screen.
- Use Prisma Studio to look at database rows.
- If an error appears, copy the full message and the file name when asking for help.
- Commit small and often; push at least daily.
