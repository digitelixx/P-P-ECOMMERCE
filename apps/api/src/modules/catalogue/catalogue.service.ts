import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

function toSlug(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `item-${Date.now()}`
  );
}

@Injectable()
export class CatalogueService {
  // Super Categories
  listSuperCategories(prisma: PrismaClient, activeOnly = false) {
    return prisma.superCategory.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }
  createSuperCategory(
    prisma: PrismaClient,
    input: { name: string; imageUrl?: string | null; isActive?: boolean; sortOrder?: number },
  ) {
    return prisma.superCategory.create({
      data: {
        name: input.name.trim(),
        slug: toSlug(input.name),
        imageUrl: input.imageUrl?.trim() || null,
        isActive: input.isActive ?? true,
        sortOrder: Number(input.sortOrder ?? 0),
      },
    });
  }
  updateSuperCategory(
    prisma: PrismaClient,
    id: string,
    input: { name: string; imageUrl?: string | null; isActive?: boolean; sortOrder?: number },
  ) {
    return prisma.superCategory.update({
      where: { id },
      data: {
        name: input.name.trim(),
        slug: toSlug(input.name),
        imageUrl: input.imageUrl?.trim() || null,
        isActive: input.isActive ?? true,
        sortOrder: Number(input.sortOrder ?? 0),
      },
    });
  }
  async deleteSuperCategory(prisma: PrismaClient, id: string) {
    const linked = await prisma.category.count({ where: { superCategoryId: id } });
    if (linked > 0) {
      throw Object.assign(
        new Error(`Cannot delete: ${linked} ${linked === 1 ? 'category is' : 'categories are'} linked. Reassign them or set this to Draft instead.`),
        { status: 409 },
      );
    }
    return prisma.superCategory.delete({ where: { id } });
  }

  // Categories
  listCategories(prisma: PrismaClient, activeOnly = false) {
    return prisma.category.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      include: { superCategory: { select: { id: true, name: true } } },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }
  createCategory(
    prisma: PrismaClient,
    input: {
      name: string;
      superCategoryId?: string | null;
      imageUrl?: string | null;
      isActive?: boolean;
      sortOrder?: number;
    },
  ) {
    return prisma.category.create({
      data: {
        name: input.name.trim(),
        slug: toSlug(input.name),
        superCategoryId: input.superCategoryId || null,
        imageUrl: input.imageUrl?.trim() || null,
        isActive: input.isActive ?? true,
        sortOrder: Number(input.sortOrder ?? 0),
      },
    });
  }
  updateCategory(
    prisma: PrismaClient,
    id: string,
    input: {
      name: string;
      superCategoryId?: string | null;
      imageUrl?: string | null;
      isActive?: boolean;
      sortOrder?: number;
    },
  ) {
    return prisma.category.update({
      where: { id },
      data: {
        name: input.name.trim(),
        slug: toSlug(input.name),
        superCategoryId: input.superCategoryId || null,
        imageUrl: input.imageUrl?.trim() || null,
        isActive: input.isActive ?? true,
        sortOrder: Number(input.sortOrder ?? 0),
      },
    });
  }
  async deleteCategory(prisma: PrismaClient, id: string) {
    const [seriesCount, productCount] = await Promise.all([
      prisma.series.count({ where: { categoryId: id } }),
      prisma.product.count({ where: { categoryId: id } }),
    ]);
    if (seriesCount > 0 || productCount > 0) {
      throw Object.assign(
        new Error(
          `Cannot delete: ${productCount} product(s) and ${seriesCount} series are linked. Reassign them or set this to Draft instead.`,
        ),
        { status: 409 },
      );
    }
    return prisma.category.delete({ where: { id } });
  }

  // Series
  listSeries(prisma: PrismaClient, activeOnly = false) {
    return prisma.series.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      include: { category: { select: { id: true, name: true } } },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }
  createSeries(
    prisma: PrismaClient,
    input: {
      name: string;
      categoryId?: string | null;
      imageUrl?: string | null;
      isActive?: boolean;
      sortOrder?: number;
    },
  ) {
    return prisma.series.create({
      data: {
        name: input.name.trim(),
        slug: toSlug(input.name),
        categoryId: input.categoryId || null,
        imageUrl: input.imageUrl?.trim() || null,
        isActive: input.isActive ?? true,
        sortOrder: Number(input.sortOrder ?? 0),
      },
    });
  }
  updateSeries(
    prisma: PrismaClient,
    id: string,
    input: {
      name: string;
      categoryId?: string | null;
      imageUrl?: string | null;
      isActive?: boolean;
      sortOrder?: number;
    },
  ) {
    return prisma.series.update({
      where: { id },
      data: {
        name: input.name.trim(),
        slug: toSlug(input.name),
        categoryId: input.categoryId || null,
        imageUrl: input.imageUrl?.trim() || null,
        isActive: input.isActive ?? true,
        sortOrder: Number(input.sortOrder ?? 0),
      },
    });
  }
  async deleteSeries(prisma: PrismaClient, id: string) {
    const linked = await prisma.product.count({ where: { seriesId: id } });
    if (linked > 0) {
      throw Object.assign(
        new Error(`Cannot delete: ${linked} ${linked === 1 ? 'product is' : 'products are'} linked. Reassign them or set this to Draft instead.`),
        { status: 409 },
      );
    }
    return prisma.series.delete({ where: { id } });
  }

  // Products
  listProducts(prisma: PrismaClient, activeOnly = false) {
    return prisma.product.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      include: {
        category: { select: { id: true, name: true } },
        series: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
  createProduct(
    prisma: PrismaClient,
    input: {
      name: string;
      description?: string | null;
      specs?: string | null;
      imageUrl?: string | null;
      images?: string | null;
      pricePaise: number;
      compareAtPricePaise?: number | null;
      sku?: string | null;
      stock?: number;
      isActive?: boolean;
      isReturnable?: boolean;
      returnWindowDays?: number;
      categoryId?: string | null;
      seriesId?: string | null;
    },
  ) {
    return prisma.product.create({
      data: {
        name: input.name.trim(),
        slug: toSlug(input.name),
        description: input.description?.trim() || null,
        specs: input.specs?.trim() || null,
        imageUrl: input.imageUrl?.trim() || null,
        images: input.images?.trim() || null,
        pricePaise: Math.max(0, Math.round(input.pricePaise)),
        compareAtPricePaise:
          input.compareAtPricePaise != null && input.compareAtPricePaise > 0
            ? Math.round(input.compareAtPricePaise)
            : null,
        sku: input.sku?.trim() || null,
        stock: Math.max(0, Math.round(input.stock ?? 0)),
        isActive: input.isActive ?? true,
        isReturnable: input.isReturnable ?? true,
        returnWindowDays: Math.max(1, Math.round(input.returnWindowDays ?? 7)),
        categoryId: input.categoryId || null,
        seriesId: input.seriesId || null,
      },
    });
  }
  updateProduct(
    prisma: PrismaClient,
    id: string,
    input: {
      name: string;
      description?: string | null;
      specs?: string | null;
      imageUrl?: string | null;
      images?: string | null;
      pricePaise: number;
      compareAtPricePaise?: number | null;
      sku?: string | null;
      stock?: number;
      isActive?: boolean;
      isReturnable?: boolean;
      returnWindowDays?: number;
      categoryId?: string | null;
      seriesId?: string | null;
    },
  ) {
    return prisma.product.update({
      where: { id },
      data: {
        name: input.name.trim(),
        slug: toSlug(input.name),
        description: input.description?.trim() || null,
        specs: input.specs?.trim() || null,
        imageUrl: input.imageUrl?.trim() || null,
        images: input.images?.trim() || null,
        pricePaise: Math.max(0, Math.round(input.pricePaise)),
        compareAtPricePaise:
          input.compareAtPricePaise != null && input.compareAtPricePaise > 0
            ? Math.round(input.compareAtPricePaise)
            : null,
        sku: input.sku?.trim() || null,
        stock: Math.max(0, Math.round(input.stock ?? 0)),
        isActive: input.isActive ?? true,
        isReturnable: input.isReturnable ?? true,
        returnWindowDays: Math.max(1, Math.round(input.returnWindowDays ?? 7)),
        categoryId: input.categoryId || null,
        seriesId: input.seriesId || null,
      },
    });
  }
  deleteProduct(prisma: PrismaClient, id: string) {
    return prisma.product.delete({ where: { id } });
  }

  // Variants
  listVariants(prisma: PrismaClient, activeOnly = false) {
    return prisma.variant.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      include: { product: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
  createVariant(
    prisma: PrismaClient,
    input: {
      productId: string;
      name: string;
      sku: string;
      attributes?: string | null;
      imageUrl?: string | null;
      pricePaise: number;
      compareAtPricePaise?: number | null;
      stock: number;
      isActive?: boolean;
    },
  ) {
    return prisma.variant.create({
      data: {
        productId: input.productId,
        name: input.name.trim(),
        sku: input.sku.trim(),
        attributes: input.attributes?.trim() || null,
        imageUrl: input.imageUrl?.trim() || null,
        pricePaise: Math.max(0, Math.round(input.pricePaise)),
        compareAtPricePaise:
          input.compareAtPricePaise != null && input.compareAtPricePaise > 0
            ? Math.round(input.compareAtPricePaise)
            : null,
        stock: Math.max(0, Math.round(input.stock)),
        isActive: input.isActive ?? true,
      },
    });
  }
  updateVariant(
    prisma: PrismaClient,
    id: string,
    input: {
      productId: string;
      name: string;
      sku: string;
      attributes?: string | null;
      imageUrl?: string | null;
      pricePaise: number;
      compareAtPricePaise?: number | null;
      stock: number;
      isActive?: boolean;
    },
  ) {
    return prisma.variant.update({
      where: { id },
      data: {
        productId: input.productId,
        name: input.name.trim(),
        sku: input.sku.trim(),
        attributes: input.attributes?.trim() || null,
        imageUrl: input.imageUrl?.trim() || null,
        pricePaise: Math.max(0, Math.round(input.pricePaise)),
        compareAtPricePaise:
          input.compareAtPricePaise != null && input.compareAtPricePaise > 0
            ? Math.round(input.compareAtPricePaise)
            : null,
        stock: Math.max(0, Math.round(input.stock)),
        isActive: input.isActive ?? true,
      },
    });
  }
  deleteVariant(prisma: PrismaClient, id: string) {
    return prisma.variant.delete({ where: { id } });
  }

  async listInventory(prisma: PrismaClient) {
    const [products, variants, balances] = await Promise.all([
      prisma.product.findMany({
        include: { variants: { select: { id: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.variant.findMany({
        include: { product: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.inventoryBalance.findMany(),
    ]);

    const balanceMap = new Map<string, { onHand: number; reserved: number }>();
    for (const b of balances) {
      const key = b.variantId ? `variant:${b.variantId}` : `product:${b.productId}`;
      const prev = balanceMap.get(key) ?? { onHand: 0, reserved: 0 };
      balanceMap.set(key, { onHand: prev.onHand + b.quantityOnHand, reserved: prev.reserved + b.quantityReserved });
    }

    const items: {
      id: string;
      type: 'product' | 'variant';
      name: string;
      productName: string;
      sku: string | null;
      stock: number;
      quantityOnHand: number;
      quantityReserved: number;
      isActive: boolean;
    }[] = [];

    for (const p of products) {
      if (p.variants.length === 0) {
        const bal = balanceMap.get(`product:${p.id}`);
        const onHand = bal ? bal.onHand : p.stock;
        const reserved = bal ? bal.reserved : 0;
        items.push({
          id: p.id,
          type: 'product',
          name: p.name,
          productName: p.name,
          sku: p.sku,
          stock: Math.max(0, onHand - reserved),
          quantityOnHand: onHand,
          quantityReserved: reserved,
          isActive: p.isActive,
        });
      }
    }

    for (const v of variants) {
      const bal = balanceMap.get(`variant:${v.id}`);
      const onHand = bal ? bal.onHand : v.stock;
      const reserved = bal ? bal.reserved : 0;
      items.push({
        id: v.id,
        type: 'variant',
        name: v.name,
        productName: v.product.name,
        sku: v.sku,
        stock: Math.max(0, onHand - reserved),
        quantityOnHand: onHand,
        quantityReserved: reserved,
        isActive: v.isActive,
      });
    }

    return items;
  }

  async adjustInventory(prisma: PrismaClient, type: 'product' | 'variant', id: string, stock: number) {
    const safeStock = Math.max(0, Math.floor(Number(stock || 0)));
    let location = await prisma.inventoryLocation.findUnique({ where: { code: 'MAIN' } });
    if (!location) {
      location = await prisma.inventoryLocation.create({ data: { name: 'Main Warehouse', code: 'MAIN', isActive: true } });
    }

    const existing = await prisma.inventoryBalance.findFirst({
      where: type === 'variant' ? { variantId: id, locationId: location.id } : { productId: id, variantId: null, locationId: location.id },
    });

    if (existing) {
      await prisma.inventoryBalance.update({
        where: { id: existing.id },
        data: { quantityOnHand: safeStock },
      });
    } else {
      await prisma.inventoryBalance.create({
        data: {
          productId: type === 'product' ? id : null,
          variantId: type === 'variant' ? id : null,
          locationId: location.id,
          quantityOnHand: safeStock,
          quantityReserved: 0,
        },
      });
    }

    await prisma.inventoryMovement.create({
      data: {
        productId: type === 'product' ? id : null,
        variantId: type === 'variant' ? id : null,
        locationId: location.id,
        movementType: 'ADJUSTMENT',
        quantity: safeStock,
        referenceType: 'ADMIN_ADJUST',
      },
    });

    if (type === 'variant') {
      return prisma.variant.update({ where: { id }, data: { stock: safeStock } });
    }
    return prisma.product.update({ where: { id }, data: { stock: safeStock } });
  }
}
