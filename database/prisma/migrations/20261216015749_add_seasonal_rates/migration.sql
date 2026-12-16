-- CreateTable
CREATE TABLE "seasonal_rates" (
    "id" UUID NOT NULL,
    "hotelId" UUID NOT NULL,
    "roomTypeId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "pricePerNightMinor" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seasonal_rates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "seasonal_rates_hotelId_startDate_endDate_idx" ON "seasonal_rates"("hotelId", "startDate", "endDate");

-- CreateIndex
CREATE INDEX "seasonal_rates_roomTypeId_startDate_endDate_idx" ON "seasonal_rates"("roomTypeId", "startDate", "endDate");

-- CreateIndex
CREATE UNIQUE INDEX "seasonal_rates_id_hotelId_key" ON "seasonal_rates"("id", "hotelId");

-- AddForeignKey
ALTER TABLE "seasonal_rates" ADD CONSTRAINT "seasonal_rates_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seasonal_rates" ADD CONSTRAINT "seasonal_rates_roomTypeId_hotelId_fkey" FOREIGN KEY ("roomTypeId", "hotelId") REFERENCES "room_types"("id", "hotelId") ON DELETE CASCADE ON UPDATE CASCADE;
