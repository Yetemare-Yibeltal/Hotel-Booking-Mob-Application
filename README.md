# Hotel Booking Platform

A multi-hotel booking and management platform for Ethiopia. Many independent hotels list their rooms, customers book and pay through a mobile app, and hotel staff run daily operations from a web dashboard.

**Grace Hotel is one of the participating hotels.** Nothing in the code is specific to it. Its information is stored as data, the same as every other hotel.

**Languages:** the mobile app, the dashboard, emails and push notifications support **English and Amharic**.

> **Status:** Phase 1-2 - Planning and folder setup. Application code does not exist yet. The commands in "Quick start" become valid after Phase 2.

## What is in this repository

| Folder          | Purpose                                                 | Technology                     |
| --------------- | ------------------------------------------------------- | ------------------------------ |
| `client/mobile` | Customer app (Android and iOS)                          | React Native, Expo, TypeScript |
| `client/admin`  | Hotel dashboard and platform admin website              | Next.js, Tailwind, TypeScript  |
| `server/api`    | REST API and all business rules                         | NestJS, TypeScript             |
| `database`      | Schema, migrations, seed data, database documents       | PostgreSQL, Prisma             |
| `packages`      | Code shared by several parts (for example status lists) | TypeScript                     |
| `docs`          | Specifications and guides                               | Markdown                       |
| `infra`         | Packaging and server files (used near launch)           | Docker, Nginx                  |
| `.github`       | Automatic checks on pull requests                       | GitHub Actions                 |

## Read these first

1. [Project overview](docs/PROJECT-OVERVIEW.md) - what we are building and why
2. [Master specification](docs/MASTER-SPEC.md) - all requirements, tagged MVP / V2 / V3
3. [Language guide](docs/I18N-GUIDE.md) - how English and Amharic work everywhere
4. [Payment flow](docs/PAYMENT-FLOW.md) - Ethiopian payment methods and verification rules
5. [Roadmap](docs/ROADMAP.md) - step-by-step build order for beginners
6. [Asset mapping](docs/ASSET-MAPPING.md) - which supplied image is used where

## Tools to install (Phase 2)

- Node.js (current LTS) and npm
- Git and a GitHub account
- Visual Studio Code
- Docker Desktop (runs PostgreSQL on your computer)
- Expo Go app on your Android or iOS phone

## Quick start (valid after Phase 2)

```bash
git clone <repository-url>
cd hotel-booking-platform
npm install
docker compose -f database/docker-compose.yml up -d
npm run db:migrate
npm run dev:api
npm run dev:mobile
```

## Team rules

- `main` always works. Never commit directly to it.
- One feature = one branch = one pull request = at least one review.
- Never commit `.env` files, keys or passwords. Use `.env.example` with placeholders.
- Every visible text goes into the English and Amharic translation files, never directly into screens.
- Commit messages are short, formal and descriptive, for example: `Establish the hotel database structure`.

## Business information

No real hotel address, price, phone number, policy or bank account is stored in this repository. Real hotel data is entered through the dashboard after each hotel approves it. Anything temporary is labelled `PLACEHOLDER` or `DEMO`.
