-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "ProblemDomain" AS ENUM ('HEALTHCARE', 'FINANCE');

-- CreateEnum
CREATE TYPE "TeamStatus" AS ENUM ('AWAITING_REGISTRATION_PAYMENT', 'REGISTRATION_PAYMENT_SUBMITTED', 'SUBMITTED_FOR_REVIEW', 'CONFIRMED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "MerchChoice" AS ENUM ('UNDECIDED', 'BUY', 'SKIP');

-- CreateEnum
CREATE TYPE "PaymentPurpose" AS ENUM ('REGISTRATION', 'MERCH');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'SUBMITTED', 'VERIFIED', 'REJECTED', 'FAILED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "MerchStatus" AS ENUM ('AWAITING_PAYMENT', 'PAYMENT_SUBMITTED', 'PAID', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ShirtSize" AS ENUM ('S', 'M', 'L', 'XL', 'XXL');

-- CreateTable
CREATE TABLE "events" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "registrationFeePaise" INTEGER NOT NULL DEFAULT 25000,
    "merchUnitPricePaise" INTEGER NOT NULL DEFAULT 35000,
    "registrationOpen" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "teams" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "nameNormalized" VARCHAR(60) NOT NULL,
    "collegeName" VARCHAR(120) NOT NULL,
    "collegeAisheCode" VARCHAR(24),
    "collegeCity" VARCHAR(80),
    "collegeState" VARCHAR(80),
    "domain" "ProblemDomain",
    "status" "TeamStatus" NOT NULL DEFAULT 'AWAITING_REGISTRATION_PAYMENT',
    "merchChoice" "MerchChoice" NOT NULL DEFAULT 'UNDECIDED',
    "resumeTokenHash" CHAR(64),
    "resumeTokenExpiresAt" TIMESTAMP(3),
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "teams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "participants" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "teamId" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "emailNormalized" VARCHAR(254) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "isTeamLead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL,
    "teamId" UUID NOT NULL,
    "purpose" "PaymentPurpose" NOT NULL,
    "amountPaise" INTEGER NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "upiReference" VARCHAR(80),
    "providerOrderId" VARCHAR(120),
    "submittedAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "verifiedBy" VARCHAR(120),
    "verificationNote" VARCHAR(500),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "merch_orders" (
    "id" UUID NOT NULL,
    "teamId" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPricePaise" INTEGER NOT NULL,
    "totalPaise" INTEGER NOT NULL,
    "status" "MerchStatus" NOT NULL DEFAULT 'AWAITING_PAYMENT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "merch_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "merch_size_quantities" (
    "id" UUID NOT NULL,
    "merchOrderId" UUID NOT NULL,
    "size" "ShirtSize" NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "merch_size_quantities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "events_slug_key" ON "events"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "teams_resumeTokenHash_key" ON "teams"("resumeTokenHash");

-- CreateIndex
CREATE INDEX "teams_eventId_status_idx" ON "teams"("eventId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "teams_id_eventId_key" ON "teams"("id", "eventId");

-- CreateIndex
CREATE UNIQUE INDEX "teams_eventId_nameNormalized_key" ON "teams"("eventId", "nameNormalized");

-- CreateIndex
CREATE INDEX "participants_teamId_idx" ON "participants"("teamId");

-- CreateIndex
CREATE UNIQUE INDEX "participants_eventId_emailNormalized_key" ON "participants"("eventId", "emailNormalized");

-- CreateIndex
CREATE UNIQUE INDEX "payments_upiReference_key" ON "payments"("upiReference");

-- CreateIndex
CREATE UNIQUE INDEX "payments_providerOrderId_key" ON "payments"("providerOrderId");

-- CreateIndex
CREATE INDEX "payments_teamId_purpose_status_idx" ON "payments"("teamId", "purpose", "status");

-- CreateIndex
CREATE UNIQUE INDEX "payments_teamId_purpose_key" ON "payments"("teamId", "purpose");

-- CreateIndex
CREATE UNIQUE INDEX "merch_orders_teamId_key" ON "merch_orders"("teamId");

-- CreateIndex
CREATE UNIQUE INDEX "merch_size_quantities_merchOrderId_size_key" ON "merch_size_quantities"("merchOrderId", "size");

-- AddForeignKey
ALTER TABLE "teams" ADD CONSTRAINT "teams_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participants" ADD CONSTRAINT "participants_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participants" ADD CONSTRAINT "participants_teamId_eventId_fkey" FOREIGN KEY ("teamId", "eventId") REFERENCES "teams"("id", "eventId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "teams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "merch_orders" ADD CONSTRAINT "merch_orders_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "teams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "merch_size_quantities" ADD CONSTRAINT "merch_size_quantities_merchOrderId_fkey" FOREIGN KEY ("merchOrderId") REFERENCES "merch_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Exactly one team lead per team. The application also requires one lead on create.
CREATE UNIQUE INDEX "participants_one_team_lead_per_team_key"
  ON "participants" ("teamId") WHERE "isTeamLead" = true;

ALTER TABLE "payments" ADD CONSTRAINT "payments_amountPaise_positive_check" CHECK ("amountPaise" > 0);
ALTER TABLE "merch_orders" ADD CONSTRAINT "merch_orders_quantity_positive_check" CHECK ("quantity" > 0);
ALTER TABLE "merch_orders" ADD CONSTRAINT "merch_orders_price_consistency_check" CHECK ("unitPricePaise" > 0 AND "totalPaise" = "quantity" * "unitPricePaise");
ALTER TABLE "merch_size_quantities" ADD CONSTRAINT "merch_size_quantities_quantity_positive_check" CHECK ("quantity" > 0);
