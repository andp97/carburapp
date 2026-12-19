-- AlterTable: Vehicle — nullable so existing rows survive the migration
ALTER TABLE "Vehicle" ADD COLUMN "fuelType" TEXT;

-- Backfill from each vehicle's most recent carburante expense.
-- Vehicles with no fuel expenses stay NULL and are handled at runtime.
UPDATE "Vehicle" AS v
SET "fuelType" = latest."fuelType"
FROM (
  SELECT DISTINCT ON ("vehicleId")
    "vehicleId",
    "fuelType"
  FROM "Expense"
  WHERE "expenseType" = 'carburante'
    AND "fuelType" IS NOT NULL
  ORDER BY "vehicleId", "date" DESC, "createdAt" DESC
) AS latest
WHERE v."id" = latest."vehicleId"
  AND v."fuelType" IS NULL;
