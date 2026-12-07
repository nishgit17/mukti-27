-- AlterTable
ALTER TABLE "merch_orders"
    ALTER COLUMN "teamId" DROP NOT NULL,
    ADD COLUMN "eventId" UUID,
    ADD COLUMN "orderCode" VARCHAR(24),
    ADD COLUMN "buyerName" VARCHAR(80),
    ADD COLUMN "buyerEmail" VARCHAR(254),
    ADD COLUMN "buyerEmailNormalized" VARCHAR(254),
    ADD COLUMN "buyerPhone" VARCHAR(20),
    ADD COLUMN "collegeName" VARCHAR(120),
    ADD COLUMN "resumeTokenHash" CHAR(64),
    ADD COLUMN "resumeTokenExpiresAt" TIMESTAMP(3),
    ADD COLUMN "submittedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "payments"
    ALTER COLUMN "teamId" DROP NOT NULL,
    ADD COLUMN "merchOrderId" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "merch_orders_orderCode_key" ON "merch_orders"("orderCode");

-- CreateIndex
CREATE UNIQUE INDEX "merch_orders_resumeTokenHash_key" ON "merch_orders"("resumeTokenHash");

-- CreateIndex
CREATE INDEX "merch_orders_eventId_status_idx" ON "merch_orders"("eventId", "status");

-- CreateIndex
CREATE INDEX "merch_orders_buyerEmailNormalized_idx" ON "merch_orders"("buyerEmailNormalized");

-- CreateIndex
CREATE UNIQUE INDEX "payments_merchOrderId_key" ON "payments"("merchOrderId");

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_merchOrderId_fkey" FOREIGN KEY ("merchOrderId") REFERENCES "merch_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "merch_orders" ADD CONSTRAINT "merch_orders_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CheckConstraints
ALTER TABLE "merch_orders" ADD CONSTRAINT "merch_orders_owner_check"
  CHECK ("teamId" IS NOT NULL OR ("buyerName" IS NOT NULL AND "buyerEmailNormalized" IS NOT NULL AND "buyerPhone" IS NOT NULL));

ALTER TABLE "payments" ADD CONSTRAINT "payments_owner_check"
  CHECK ("teamId" IS NOT NULL OR "merchOrderId" IS NOT NULL);
