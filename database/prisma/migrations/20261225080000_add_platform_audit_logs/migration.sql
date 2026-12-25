CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actorUserId" UUID,
    "hotelId" UUID,
    "action" VARCHAR(100) NOT NULL,
    "entityType" VARCHAR(100) NOT NULL,
    "entityId" VARCHAR(255),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "audit_logs_actorUserId_createdAt_idx"
    ON "audit_logs"("actorUserId", "createdAt");

CREATE INDEX "audit_logs_hotelId_createdAt_idx"
    ON "audit_logs"("hotelId", "createdAt");

CREATE INDEX "audit_logs_entityType_entityId_idx"
    ON "audit_logs"("entityType", "entityId");

CREATE INDEX "audit_logs_action_createdAt_idx"
    ON "audit_logs"("action", "createdAt");
