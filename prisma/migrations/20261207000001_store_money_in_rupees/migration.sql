-- Store all monetary values directly in rupees, not paise.
ALTER TABLE "payments" DROP CONSTRAINT "payments_amountPaise_positive_check";
ALTER TABLE "merch_orders" DROP CONSTRAINT "merch_orders_price_consistency_check";

ALTER TABLE "events" RENAME COLUMN "registrationFeePaise" TO "registrationFeeRupees";
ALTER TABLE "events" RENAME COLUMN "merchUnitPricePaise" TO "merchUnitPriceRupees";
ALTER TABLE "events" ALTER COLUMN "registrationFeeRupees" SET DEFAULT 250;
ALTER TABLE "events" ALTER COLUMN "merchUnitPriceRupees" SET DEFAULT 350;
UPDATE "events"
SET "registrationFeeRupees" = "registrationFeeRupees" / 100,
    "merchUnitPriceRupees" = "merchUnitPriceRupees" / 100;

ALTER TABLE "payments" RENAME COLUMN "amountPaise" TO "amountRupees";
UPDATE "payments" SET "amountRupees" = "amountRupees" / 100;

ALTER TABLE "merch_orders" RENAME COLUMN "unitPricePaise" TO "unitPriceRupees";
ALTER TABLE "merch_orders" RENAME COLUMN "totalPaise" TO "totalRupees";
UPDATE "merch_orders"
SET "unitPriceRupees" = "unitPriceRupees" / 100,
    "totalRupees" = "totalRupees" / 100;

ALTER TABLE "payments" ADD CONSTRAINT "payments_amountRupees_positive_check" CHECK ("amountRupees" > 0);
ALTER TABLE "merch_orders" ADD CONSTRAINT "merch_orders_price_consistency_check" CHECK ("unitPriceRupees" > 0 AND "totalRupees" = "quantity" * "unitPriceRupees");
