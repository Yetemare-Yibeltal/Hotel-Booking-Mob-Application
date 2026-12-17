-- CreateEnum
CREATE TYPE "HotelPaymentAccountType" AS ENUM ('BANK_TRANSFER', 'TELEBIRR');

-- CreateTable
CREATE TABLE "hotel_payment_accounts" (
    "id" UUID NOT NULL,
    "hotelId" UUID NOT NULL,
    "type" "HotelPaymentAccountType" NOT NULL,
    "providerName" VARCHAR(100) NOT NULL,
    "accountNumber" VARCHAR(100),
    "phoneNumber" VARCHAR(30),
    "accountHolderName" VARCHAR(150) NOT NULL,
    "instructions" VARCHAR(500),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hotel_payment_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "hotel_payment_accounts_hotelId_type_isActive_displayOrder_idx" ON "hotel_payment_accounts"("hotelId", "type", "isActive", "displayOrder");

-- AddForeignKey
ALTER TABLE "hotel_payment_accounts" ADD CONSTRAINT "hotel_payment_accounts_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;
