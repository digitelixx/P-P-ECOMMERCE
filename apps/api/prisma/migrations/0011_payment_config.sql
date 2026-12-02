-- Add optional JSON paymentConfig to ModuleSettings
ALTER TABLE "ModuleSettings" ADD COLUMN "paymentConfig" TEXT;
