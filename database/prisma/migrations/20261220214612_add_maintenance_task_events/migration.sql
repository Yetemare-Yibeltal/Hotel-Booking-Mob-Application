-- CreateEnum
CREATE TYPE "MaintenanceTaskEventType" AS ENUM ('CREATED', 'ASSIGNED', 'UNASSIGNED', 'STARTED', 'COMPLETED', 'CANCELLED', 'STATUS_CHANGED');

-- CreateTable
CREATE TABLE "maintenance_task_events" (
    "id" UUID NOT NULL,
    "hotelId" UUID NOT NULL,
    "taskId" UUID NOT NULL,
    "actorUserId" UUID NOT NULL,
    "eventType" "MaintenanceTaskEventType" NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "maintenance_task_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "maintenance_task_events_hotelId_taskId_createdAt_idx" ON "maintenance_task_events"("hotelId", "taskId", "createdAt");

-- CreateIndex
CREATE INDEX "maintenance_task_events_actorUserId_createdAt_idx" ON "maintenance_task_events"("actorUserId", "createdAt");

-- AddForeignKey
ALTER TABLE "maintenance_task_events" ADD CONSTRAINT "maintenance_task_events_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "hotels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_task_events" ADD CONSTRAINT "maintenance_task_events_taskId_hotelId_fkey" FOREIGN KEY ("taskId", "hotelId") REFERENCES "maintenance_tasks"("id", "hotelId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_task_events" ADD CONSTRAINT "maintenance_task_events_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
