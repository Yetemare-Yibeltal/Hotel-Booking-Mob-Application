-- CreateTable
CREATE TABLE "room_type_images" (
    "id" UUID NOT NULL,
    "hotelId" UUID NOT NULL,
    "roomTypeId" UUID NOT NULL,
    "imageUrl" VARCHAR(2048) NOT NULL,
    "publicId" VARCHAR(255) NOT NULL,
    "altText" VARCHAR(300),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "room_type_images_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "room_type_images_hotelId_roomTypeId_sortOrder_idx" ON "room_type_images"("hotelId", "roomTypeId", "sortOrder");

-- CreateIndex
CREATE INDEX "room_type_images_roomTypeId_isPrimary_idx" ON "room_type_images"("roomTypeId", "isPrimary");

-- AddForeignKey
ALTER TABLE "room_type_images" ADD CONSTRAINT "room_type_images_roomTypeId_hotelId_fkey" FOREIGN KEY ("roomTypeId", "hotelId") REFERENCES "room_types"("id", "hotelId") ON DELETE CASCADE ON UPDATE CASCADE;
