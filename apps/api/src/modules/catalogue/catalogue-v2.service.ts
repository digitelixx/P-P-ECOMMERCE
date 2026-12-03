import type { PrismaClient } from '@prisma/client';

export class CatalogueV2Service {
  // ── Brands ────────────────────────────────────────────────────────────────
  listBrands(prisma: PrismaClient, activeOnly = false) {
    return prisma.brand.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      orderBy: { name: 'asc' },
    });
  }

  createBrand(
    prisma: PrismaClient,
    input: { name: string; slug?: string; logoKey?: string | null; description?: string | null; isActive?: boolean },
  ) {
    const slug = (input.slug || input.name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-');
    return prisma.brand.create({
      data: {
        name: input.name.trim(),
        slug,
        logoKey: input.logoKey || null,
        description: input.description || null,
        isActive: input.isActive ?? true,
      },
    });
  }

  updateBrand(
    prisma: PrismaClient,
    id: string,
    input: { name?: string; logoKey?: string | null; description?: string | null; isActive?: boolean },
  ) {
    return prisma.brand.update({ where: { id }, data: input });
  }

  deleteBrand(prisma: PrismaClient, id: string) {
    return prisma.brand.delete({ where: { id } });
  }

  // ── Attributes & Options ──────────────────────────────────────────────────
  listAttributes(prisma: PrismaClient) {
    return prisma.attribute.findMany({
      include: { options: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { name: 'asc' },
    });
  }

  async createAttribute(
    prisma: PrismaClient,
    input: { code?: string; name: string; type?: string; isFilterable?: boolean; isRequired?: boolean; options?: string[] },
  ) {
    const code = (input.code || input.name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_');
    const attr = await prisma.attribute.create({
      data: {
        code,
        name: input.name.trim(),
        type: input.type || 'TEXT',
        isFilterable: input.isFilterable ?? false,
        isRequired: input.isRequired ?? false,
      },
    });
    if (input.options && input.options.length > 0) {
      for (let i = 0; i < input.options.length; i++) {
        await prisma.attributeOption.create({
          data: { attributeId: attr.id, value: input.options[i].trim(), sortOrder: i },
        });
      }
    }
    return prisma.attribute.findUnique({ where: { id: attr.id }, include: { options: true } });
  }

  updateAttribute(
    prisma: PrismaClient,
    id: string,
    input: { name?: string; type?: string; isFilterable?: boolean; isRequired?: boolean },
  ) {
    return prisma.attribute.update({ where: { id }, data: input, include: { options: true } });
  }

  deleteAttribute(prisma: PrismaClient, id: string) {
    return prisma.attribute.delete({ where: { id } });
  }

  addAttributeOption(prisma: PrismaClient, attributeId: string, value: string, sortOrder = 0) {
    return prisma.attributeOption.create({
      data: { attributeId, value: value.trim(), sortOrder },
    });
  }

  deleteAttributeOption(prisma: PrismaClient, optionId: string) {
    return prisma.attributeOption.delete({ where: { id: optionId } });
  }

  // ── Product M2M (Categories & Series) ─────────────────────────────────────
  async setProductCategories(prisma: PrismaClient, productId: string, categoryIds: string[]) {
    await prisma.productCategory.deleteMany({ where: { productId } });
    for (const categoryId of categoryIds) {
      await prisma.productCategory.create({ data: { productId, categoryId } });
    }
    return prisma.productCategory.findMany({ where: { productId }, include: { category: true } });
  }

  async setProductSeries(prisma: PrismaClient, productId: string, seriesIds: string[]) {
    await prisma.productSeries.deleteMany({ where: { productId } });
    for (const seriesId of seriesIds) {
      await prisma.productSeries.create({ data: { productId, seriesId } });
    }
    return prisma.productSeries.findMany({ where: { productId }, include: { series: true } });
  }

  // ── Product & Variant Attribute Values ────────────────────────────────────
  async setProductAttributes(
    prisma: PrismaClient,
    productId: string,
    values: { attributeId: string; optionId?: string | null; valueText?: string | null }[],
  ) {
    await prisma.productAttributeValue.deleteMany({ where: { productId } });
    for (const v of values) {
      await prisma.productAttributeValue.create({
        data: { productId, attributeId: v.attributeId, optionId: v.optionId ?? null, valueText: v.valueText ?? null },
      });
    }
    return prisma.productAttributeValue.findMany({
      where: { productId },
      include: { attribute: true, option: true },
    });
  }

  async setVariantAttributes(
    prisma: PrismaClient,
    variantId: string,
    values: { attributeId: string; optionId?: string | null; valueText?: string | null }[],
  ) {
    await prisma.variantAttributeValue.deleteMany({ where: { variantId } });
    for (const v of values) {
      await prisma.variantAttributeValue.create({
        data: { variantId, attributeId: v.attributeId, optionId: v.optionId ?? null, valueText: v.valueText ?? null },
      });
    }
    return prisma.variantAttributeValue.findMany({
      where: { variantId },
      include: { attribute: true, option: true },
    });
  }

  // ── Product Media ─────────────────────────────────────────────────────────
  listProductMedia(prisma: PrismaClient, productId: string) {
    return prisma.productMedia.findMany({
      where: { productId },
      orderBy: { sortOrder: 'asc' },
    });
  }

  addProductMedia(
    prisma: PrismaClient,
    input: { productId: string; variantId?: string | null; fileKey: string; fileType: string; altText?: string | null; sortOrder?: number },
  ) {
    return prisma.productMedia.create({ data: input });
  }

  updateProductMedia(
    prisma: PrismaClient,
    id: string,
    input: { altText?: string | null; sortOrder?: number },
  ) {
    return prisma.productMedia.update({ where: { id }, data: input });
  }

  deleteProductMedia(prisma: PrismaClient, id: string) {
    return prisma.productMedia.delete({ where: { id } });
  }

  // ── Variant Combination Key ───────────────────────────────────────────────
  buildCombinationKey(values: { attributeId: string; optionId?: string | null; valueText?: string | null }[]) {
    return [...values]
      .sort((a, b) => a.attributeId.localeCompare(b.attributeId))
      .map((v) => `${v.attributeId}:${v.optionId || v.valueText || ''}`)
      .join('|');
  }

  // ── Product Relations & Bundles ───────────────────────────────────────────
  listProductRelations(prisma: PrismaClient, productId: string) {
    return prisma.productRelation.findMany({ where: { productId }, orderBy: { sortOrder: 'asc' } });
  }

  addProductRelation(
    prisma: PrismaClient,
    input: { productId: string; relatedProductId: string; type?: string; sortOrder?: number },
  ) {
    return prisma.productRelation.create({
      data: {
        productId: input.productId,
        relatedProductId: input.relatedProductId,
        type: input.type || 'RELATED',
        sortOrder: input.sortOrder ?? 0,
      },
    });
  }

  deleteProductRelation(prisma: PrismaClient, id: string) {
    return prisma.productRelation.delete({ where: { id } });
  }

  listBundleItems(prisma: PrismaClient, bundleProductId: string) {
    return prisma.productBundleItem.findMany({ where: { bundleProductId } });
  }

  addBundleItem(
    prisma: PrismaClient,
    input: { bundleProductId: string; componentProductId: string; componentVariantId?: string | null; quantity?: number },
  ) {
    return prisma.productBundleItem.create({
      data: {
        bundleProductId: input.bundleProductId,
        componentProductId: input.componentProductId,
        componentVariantId: input.componentVariantId ?? null,
        quantity: Math.max(1, input.quantity ?? 1),
      },
    });
  }

  deleteBundleItem(prisma: PrismaClient, id: string) {
    return prisma.productBundleItem.delete({ where: { id } });
  }

  // ── Product Translations ──────────────────────────────────────────────────
  listTranslations(prisma: PrismaClient, productId: string) {
    return prisma.productTranslation.findMany({ where: { productId } });
  }

  upsertTranslation(
    prisma: PrismaClient,
    input: { productId: string; locale: string; name: string; shortDescription?: string | null; description?: string | null; metaTitle?: string | null; metaDescription?: string | null },
  ) {
    return prisma.productTranslation.upsert({
      where: { productId_locale: { productId: input.productId, locale: input.locale } },
      update: {
        name: input.name,
        shortDescription: input.shortDescription ?? null,
        description: input.description ?? null,
        metaTitle: input.metaTitle ?? null,
        metaDescription: input.metaDescription ?? null,
      },
      create: input,
    });
  }

  // ── Idempotent Inventory Backfill ─────────────────────────────────────────
  async backfillInventory(prisma: PrismaClient) {
    let location = await prisma.inventoryLocation.findUnique({ where: { code: 'MAIN' } });
    if (!location) {
      location = await prisma.inventoryLocation.create({ data: { name: 'Main Warehouse', code: 'MAIN', isActive: true } });
    }
    const [products, variants] = await Promise.all([
      prisma.product.findMany({ select: { id: true, stock: true, variants: { select: { id: true } } } }),
      prisma.variant.findMany({ select: { id: true, productId: true, stock: true } }),
    ]);
    let created = 0;
    for (const p of products) {
      if (p.variants.length > 0) continue;
      const existing = await prisma.inventoryBalance.findFirst({
        where: { productId: p.id, variantId: null, locationId: location.id },
      });
      if (!existing) {
        await prisma.inventoryBalance.create({
          data: { productId: p.id, locationId: location.id, quantityOnHand: p.stock, quantityReserved: 0 },
        });
        created += 1;
      }
    }
    for (const v of variants) {
      const existing = await prisma.inventoryBalance.findFirst({
        where: { variantId: v.id, locationId: location.id },
      });
      if (!existing) {
        await prisma.inventoryBalance.create({
          data: { productId: v.productId, variantId: v.id, locationId: location.id, quantityOnHand: v.stock, quantityReserved: 0 },
        });
        created += 1;
      }
    }
    return { locationId: location.id, backfilledCount: created };
  }
}
