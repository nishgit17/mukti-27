ALTER TABLE "payments" ADD COLUMN "providerPaymentId" VARCHAR(120);
CREATE UNIQUE INDEX "payments_providerPaymentId_key" ON "payments"("providerPaymentId");
