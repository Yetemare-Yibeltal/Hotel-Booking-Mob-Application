-- CreateTable
CREATE TABLE "hotel_gallery_images" (
    "id" UUID NOT NULL,
    "hotelId" UUID NOT NULL,
    "imageUrl" VARCHAR(2048) NOT NULL,
    "altText" VARCHAR(300),
    "caption" VARCHAR(500),
    "isCover" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hotel_gallery_images_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "hotel_gallery_images_hotelId_sortOrder_idx" ON "hotel_gallery_images"("hotelId", "sortOrder");

-- CreateIndex
CREATE INDEX "hotel_gallery_images_hotelId_isCover_idx" ON "hotel_gallery_images"("hotelId", "isCover");

-- AddForeignKey
ALTER TABLE "hotel_gallery_images" ADD CONSTRAINT "hotel_gallery_images_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;
