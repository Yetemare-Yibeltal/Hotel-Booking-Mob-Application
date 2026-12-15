-- CreateEnum
CREATE TYPE "HousekeepingTaskEventType" AS ENUM ('CREATED', 'ASSIGNED', 'UNASSIGNED', 'STARTED', 'COMPLETED', 'CANCELLED');

-- CreateTable
CREATE TABLE "housekeeping_task_events" (
    "id" UUID NOT NULL,
    "hotelId" UUID NOT NULL,
    "taskId" UUID NOT NULL,
    "actorUserId" UUID NOT NULL,
    "eventType" "HousekeepingTaskEventType" NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "housekeeping_task_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "housekeeping_task_events_hotelId_taskId_createdAt_idx" ON "housekeeping_task_events"("hotelId", "taskId", "createdAt");

-- CreateIndex
CREATE INDEX "housekeeping_task_events_actorUserId_createdAt_idx" ON "housekeeping_task_events"("actorUserId", "createdAt");

-- AddForeignKey
ALTER TABLE "housekeeping_task_events" ADD CONSTRAINT "housekeeping_task_events_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "hotels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housekeeping_task_events" ADD CONSTRAINT "housekeeping_task_events_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "housekeeping_tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "housekeeping_task_events" ADD CONSTRAINT "housekeeping_task_events_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
