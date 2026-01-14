-- Migrate existing calories from MealPhoto to CalorieEntry
-- Step 1: Add mealPhotoId column to CalorieEntry
ALTER TABLE "CalorieEntry" ADD COLUMN IF NOT EXISTS "mealPhotoId" TEXT;

-- Step 2: Migrate existing calories from MealPhoto to CalorieEntry
INSERT INTO "CalorieEntry" (id, "patientId", date, calories, source, "createdAt", "updatedAt", "mealPhotoId")
SELECT 
  gen_random_uuid(),
  "patientId",
  date,
  calories,
  'NUTRITIONIST',
  "createdAt",
  NOW(),
  id
FROM "MealPhoto"
WHERE calories IS NOT NULL
ON CONFLICT DO NOTHING;

-- Step 3: Add foreign key constraint
ALTER TABLE "CalorieEntry" ADD CONSTRAINT "CalorieEntry_mealPhotoId_fkey" 
  FOREIGN KEY ("mealPhotoId") REFERENCES "MealPhoto"("id") ON DELETE SET NULL;

-- Step 4: Create unique index for mealPhotoId
CREATE UNIQUE INDEX IF NOT EXISTS "CalorieEntry_mealPhotoId_key" ON "CalorieEntry"("mealPhotoId");

-- Step 5: Remove calories column from MealPhoto
ALTER TABLE "MealPhoto" DROP COLUMN IF EXISTS "calories";

