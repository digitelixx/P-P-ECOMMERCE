-- Add granular Payment Management mode toggles
ALTER TABLE "ModuleSettings" ADD COLUMN "onlinePaymentEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "ModuleSettings" ADD COLUMN "codEnabled" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "ModuleSettings" ADD COLUMN "manualUpiEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "ModuleSettings" ADD COLUMN "whatsappOrderEnabled" BOOLEAN NOT NULL DEFAULT false;
