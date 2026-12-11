/*
  Warnings:

  - A unique constraint covering the columns `[id,hotelId]` on the table `bookings` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[id,hotelId]` on the table `rooms` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateTable
CREATE TABLE "room_assignments" (
    "id" UUID NOT NULL,
    "hotelId" UUID NOT NULL,
    "bookingId" UUID NOT NULL,
    "roomId" UUID NOT NULL,
    "assignedByUserId" UUID NOT NULL,
    "releasedAt" TIMESTAMP(3),
    "releaseReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "room_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "room_assignments_hotelId_bookingId_releasedAt_idx" ON "room_assignments"("hotelId", "bookingId", "releasedAt");

-- CreateIndex
CREATE INDEX "room_assignments_hotelId_roomId_releasedAt_idx" ON "room_assignments"("hotelId", "roomId", "releasedAt");

-- CreateIndex
CREATE INDEX "room_assignments_assignedByUserId_createdAt_idx" ON "room_assignments"("assignedByUserId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "bookings_id_hotelId_key" ON "bookings"("id", "hotelId");

-- CreateIndex
CREATE UNIQUE INDEX "rooms_id_hotelId_key" ON "rooms"("id", "hotelId");

-- AddForeignKey
ALTER TABLE "room_assignments" ADD CONSTRAINT "room_assignments_bookingId_hotelId_fkey" FOREIGN KEY ("bookingId", "hotelId") REFERENCES "bookings"("id", "hotelId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_assignments" ADD CONSTRAINT "room_assignments_roomId_hotelId_fkey" FOREIGN KEY ("roomId", "hotelId") REFERENCES "rooms"("id", "hotelId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_assignments" ADD CONSTRAINT "room_assignments_assignedByUserId_fkey" FOREIGN KEY ("assignedByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
