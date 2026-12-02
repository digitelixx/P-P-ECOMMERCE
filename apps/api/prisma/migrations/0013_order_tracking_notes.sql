-- Add optional trackingNumber and notes to Order
ALTER TABLE "Order" ADD COLUMN "trackingNumber" TEXT;
ALTER TABLE "Order" ADD COLUMN "notes" TEXT;
