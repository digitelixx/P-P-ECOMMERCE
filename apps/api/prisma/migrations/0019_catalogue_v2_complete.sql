CREATE TABLE "ProductCategory" (
  "productId" TEXT NOT NULL,
  "categoryId" TEXT NOT NULL,
  PRIMARY KEY ("productId", "categoryId")
);

CREATE TABLE "VariantAttributeValue" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "variantId" TEXT NOT NULL,
  "attributeId" TEXT NOT NULL,
  "optionId" TEXT,
  "valueText" TEXT
);
