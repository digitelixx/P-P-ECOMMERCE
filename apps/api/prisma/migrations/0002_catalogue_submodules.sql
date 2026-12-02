-- Add granular Catalogue Management sub-toggles
ALTER TABLE "ModuleSettings" ADD COLUMN "superCategoryEnabled" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "ModuleSettings" ADD COLUMN "categoryEnabled" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "ModuleSettings" ADD COLUMN "seriesEnabled" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "ModuleSettings" ADD COLUMN "variantEnabled" BOOLEAN NOT NULL DEFAULT true;
