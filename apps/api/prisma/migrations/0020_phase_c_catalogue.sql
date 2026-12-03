ALTER TABLE "ModuleSettings" ADD COLUMN "defaultCurrencyCode" TEXT NOT NULL DEFAULT 'INR';
ALTER TABLE "ModuleSettings" ADD COLUMN "currencyPrecision" INTEGER NOT NULL DEFAULT 2;
ALTER TABLE "Order" ADD COLUMN "currencyCode" TEXT NOT NULL DEFAULT 'INR';
ALTER TABLE "Product" ADD COLUMN "costPricePaise" INTEGER;
ALTER TABLE "Product" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'DRAFT';
ALTER TABLE "Variant" ADD COLUMN "combinationKey" TEXT;
ALTER TABLE "ProductMedia" ADD COLUMN "caption" TEXT;
ALTER TABLE "ProductMedia" ADD COLUMN "fileSize" INTEGER;
ALTER TABLE "ProductMedia" ADD COLUMN "isPrimary" BOOLEAN NOT NULL DEFAULT 0;
ALTER TABLE "ProductMedia" ADD COLUMN "deletedAt" DATETIME;

CREATE UNIQUE INDEX "Variant_productId_combinationKey_key" ON "Variant"("productId", "combinationKey");

CREATE TABLE "ProductRelation" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "productId" TEXT NOT NULL,
  "relatedProductId" TEXT NOT NULL,
  "type" TEXT NOT NULL DEFAULT 'RELATED',
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "ProductRelation_productId_relatedProductId_type_key" ON "ProductRelation"("productId", "relatedProductId", "type");

CREATE TABLE "ProductBundleItem" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "bundleProductId" TEXT NOT NULL,
  "componentProductId" TEXT NOT NULL,
  "componentVariantId" TEXT,
  "quantity" INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE "ProductTranslation" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "productId" TEXT NOT NULL,
  "locale" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "shortDescription" TEXT,
  "description" TEXT,
  "metaTitle" TEXT,
  "metaDescription" TEXT
);
CREATE UNIQUE INDEX "ProductTranslation_productId_locale_key" ON "ProductTranslation"("productId", "locale");
