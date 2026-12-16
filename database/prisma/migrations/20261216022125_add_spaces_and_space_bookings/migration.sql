-- CreateEnum
CREATE TYPE "SpaceCategory" AS ENUM ('CONFERENCE_HALL', 'EVENT_HALL', 'RESTAURANT', 'SWIMMING_POOL', 'GYM', 'SPA', 'OTHER');

-- CreateEnum
CREATE TYPE "SpaceStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'MAINTENANCE');

-- CreateEnum
CREATE TYPE "SpaceBookingStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED', 'REJECTED', 'COMPLETED', 'NO_SHOW');

-- CreateTable
CREATE TABLE "spaces" (
    "id" UUID NOT NULL,
    "hotelId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "nameAm" TEXT,
    "description" TEXT,
    "descriptionAm" TEXT,
    "category" "SpaceCategory" NOT NULL DEFAULT 'OTHER',
    "capacity" INTEGER NOT NULL,
    "location" TEXT,
    "pricePerHourMinor" INTEGER,
    "pricePerDayMinor" INTEGER,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'ETB',
    "status" "SpaceStatus" NOT NULL DEFAULT 'ACTIVE',
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "spaces_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "space_bookings" (
    "id" UUID NOT NULL,
    "hotelId" UUID NOT NULL,
    "spaceId" UUID NOT NULL,
    "customerName" TEXT NOT NULL,
    "customerPhone" TEXT,
    "customerEmail" TEXT,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "guestCount" INTEGER NOT NULL,
    "totalAmountMinor" INTEGER NOT NULL,
    "status" "SpaceBookingStatus" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "space_bookings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "spaces_hotelId_status_idx" ON "spaces"("hotelId", "status");

-- CreateIndex
CREATE INDEX "spaces_hotelId_category_idx" ON "spaces"("hotelId", "category");

-- CreateIndex
CREATE UNIQUE INDEX "spaces_id_hotelId_key" ON "spaces"("id", "hotelId");

-- CreateIndex
CREATE INDEX "space_bookings_hotelId_startAt_endAt_idx" ON "space_bookings"("hotelId", "startAt", "endAt");

-- CreateIndex
CREATE INDEX "space_bookings_spaceId_startAt_endAt_idx" ON "space_bookings"("spaceId", "startAt", "endAt");

-- CreateIndex
CREATE INDEX "space_bookings_hotelId_status_idx" ON "space_bookings"("hotelId", "status");

-- AddForeignKey
ALTER TABLE "spaces" ADD CONSTRAINT "spaces_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "space_bookings" ADD CONSTRAINT "space_bookings_spaceId_hotelId_fkey" FOREIGN KEY ("spaceId", "hotelId") REFERENCES "spaces"("id", "hotelId") ON DELETE CASCADE ON UPDATE CASCADE;
