ALTER TABLE "events" ALTER COLUMN "merchUnitPriceRupees" SET DEFAULT 329;

UPDATE "events"
SET "merchUnitPriceRupees" = 329
WHERE "merchUnitPriceRupees" IN (320, 350);
