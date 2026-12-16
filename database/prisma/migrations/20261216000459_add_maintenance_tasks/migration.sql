-- CreateEnum
CREATE TYPE "MaintenanceTaskStatus" AS ENUM ('REPORTED', 'SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "MaintenanceTaskPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');

-- CreateTable
CREATE TABLE "maintenance_tasks" (
    "id" UUID NOT NULL,
    "hotelId" UUID NOT NULL,
    "roomId" UUID NOT NULL,
    "reportedByUserId" UUID NOT NULL,
    "assignedToUserId" UUID,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT,
    "status" "MaintenanceTaskStatus" NOT NULL DEFAULT 'REPORTED',
    "priority" "MaintenanceTaskPriority" NOT NULL DEFAULT 'NORMAL',
    "scheduledFor" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "resolutionNotes" TEXT,
    "costMinor" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "maintenance_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "maintenance_tasks_hotelId_status_createdAt_idx" ON "maintenance_tasks"("hotelId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "maintenance_tasks_hotelId_roomId_status_idx" ON "maintenance_tasks"("hotelId", "roomId", "status");

-- CreateIndex
CREATE INDEX "maintenance_tasks_hotelId_assignedToUserId_status_idx" ON "maintenance_tasks"("hotelId", "assignedToUserId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "maintenance_tasks_id_hotelId_key" ON "maintenance_tasks"("id", "hotelId");

-- AddForeignKey
ALTER TABLE "maintenance_tasks" ADD CONSTRAINT "maintenance_tasks_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "hotels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_tasks" ADD CONSTRAINT "maintenance_tasks_roomId_hotelId_fkey" FOREIGN KEY ("roomId", "hotelId") REFERENCES "rooms"("id", "hotelId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_tasks" ADD CONSTRAINT "maintenance_tasks_reportedByUserId_fkey" FOREIGN KEY ("reportedByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_tasks" ADD CONSTRAINT "maintenance_tasks_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
