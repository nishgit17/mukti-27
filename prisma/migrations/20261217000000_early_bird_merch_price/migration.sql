ALTER TABLE "events" ALTER COLUMN "merchUnitPriceRupees" SET DEFAULT 320;

UPDATE "events"
SET "merchUnitPriceRupees" = 320
WHERE "merchUnitPriceRupees" = 350;
