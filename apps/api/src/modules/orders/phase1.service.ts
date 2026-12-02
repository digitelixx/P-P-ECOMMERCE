import type { PrismaClient } from '@prisma/client';

export class Phase1Service {
  // ── Coupons ───────────────────────────────────────────────────────────────
  listCoupons(prisma: PrismaClient) {
    return prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async createCoupon(
    prisma: PrismaClient,
    input: {
      code: string;
      type: string;
      value: number;
      minOrderPaise?: number;
      maxDiscountPaise?: number | null;
      usageLimit?: number | null;
      expiresAt?: string | null;
      isActive?: boolean;
    },
  ) {
    const code = input.code.trim().toUpperCase();
    if (!code) throw Object.assign(new Error('Coupon code is required'), { status: 400 });
    return prisma.coupon.create({
      data: {
        code,
        type: input.type === 'FLAT' ? 'FLAT' : 'PERCENT',
        value: Math.max(1, Math.round(input.value)),
        minOrderPaise: Math.max(0, Math.round(input.minOrderPaise ?? 0)),
        maxDiscountPaise: input.maxDiscountPaise ? Math.round(input.maxDiscountPaise) : null,
        usageLimit: input.usageLimit ? Math.round(input.usageLimit) : null,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        isActive: input.isActive ?? true,
      },
    });
  }

  updateCoupon(
    prisma: PrismaClient,
    id: string,
    input: { isActive?: boolean; usageLimit?: number | null; expiresAt?: string | null },
  ) {
    return prisma.coupon.update({
      where: { id },
      data: {
        ...(typeof input.isActive === 'boolean' ? { isActive: input.isActive } : {}),
        ...(input.usageLimit !== undefined ? { usageLimit: input.usageLimit } : {}),
        ...(input.expiresAt !== undefined
          ? { expiresAt: input.expiresAt ? new Date(input.expiresAt) : null }
          : {}),
      },
    });
  }

  deleteCoupon(prisma: PrismaClient, id: string) {
    return prisma.coupon.delete({ where: { id } });
  }

  async validateCoupon(prisma: PrismaClient, codeRaw: string, subtotalPaise: number) {
    const code = codeRaw.trim().toUpperCase();
    if (!code) throw Object.assign(new Error('Coupon code is required'), { status: 400 });
    const coupon = await prisma.coupon.findUnique({ where: { code } });
    if (!coupon || !coupon.isActive) {
      throw Object.assign(new Error('Invalid or inactive coupon code'), { status: 400 });
    }
    if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
      throw Object.assign(new Error('This coupon has expired'), { status: 400 });
    }
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      throw Object.assign(new Error('Coupon usage limit reached'), { status: 400 });
    }
    if (subtotalPaise < coupon.minOrderPaise) {
      throw Object.assign(
        new Error(`Minimum order ₹${(coupon.minOrderPaise / 100).toFixed(0)} required`),
        { status: 400 },
      );
    }

    let discountPaise =
      coupon.type === 'PERCENT'
        ? Math.round((subtotalPaise * coupon.value) / 100)
        : coupon.value;

    if (coupon.maxDiscountPaise !== null && discountPaise > coupon.maxDiscountPaise) {
      discountPaise = coupon.maxDiscountPaise;
    }
    if (discountPaise > subtotalPaise) {
      discountPaise = subtotalPaise;
    }

    return {
      valid: true,
      code: coupon.code,
      type: coupon.type,
      discountPaise,
      finalTotalPaise: Math.max(0, subtotalPaise - discountPaise),
    };
  }

  // ── Analytics ─────────────────────────────────────────────────────────────
  async getAnalytics(prisma: PrismaClient, range: string) {
    const now = new Date();
    let since: Date | undefined;
    if (range === 'today') {
      since = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (range === '7d') {
      since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (range === '30d') {
      since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const orders = await prisma.order.findMany({
      where: since ? { createdAt: { gte: since } } : undefined,
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });

    const statusBreakdown: Record<string, number> = {};
    let totalRevenuePaise = 0;
    let validOrderCount = 0;
    const productMap = new Map<string, { productName: string; quantity: number; revenuePaise: number }>();

    for (const o of orders) {
      statusBreakdown[o.orderStatus] = (statusBreakdown[o.orderStatus] ?? 0) + 1;
      if (o.orderStatus !== 'CANCELLED' && o.orderStatus !== 'REFUNDED') {
        totalRevenuePaise += o.totalPaise;
        validOrderCount += 1;
        for (const item of o.items) {
          const prev = productMap.get(item.productName) ?? {
            productName: item.productName,
            quantity: 0,
            revenuePaise: 0,
          };
          prev.quantity += item.quantity;
          prev.revenuePaise += item.unitPricePaise * item.quantity;
          productMap.set(item.productName, prev);
        }
      }
    }

    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenuePaise - a.revenuePaise)
      .slice(0, 10);

    return {
      totalRevenuePaise,
      totalOrders: orders.length,
      deliveredOrders: statusBreakdown['DELIVERED'] ?? 0,
      cancelledOrders: statusBreakdown['CANCELLED'] ?? 0,
      avgOrderValuePaise: validOrderCount > 0 ? Math.round(totalRevenuePaise / validOrderCount) : 0,
      statusBreakdown,
      topProducts,
    };
  }

  // ── Reviews ───────────────────────────────────────────────────────────────
  listReviews(prisma: PrismaClient) {
    return prisma.review.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async listStorefrontReviews(prisma: PrismaClient, productId: string) {
    const reviews = await prisma.review.findMany({
      where: { productId, status: 'APPROVED' },
      orderBy: { createdAt: 'desc' },
    });
    const totalCount = reviews.length;
    const averageRating =
      totalCount > 0
        ? Number((reviews.reduce((s, r) => s + r.rating, 0) / totalCount).toFixed(1))
        : 0;
    return { reviews, totalCount, averageRating };
  }

  createStorefrontReview(
    prisma: PrismaClient,
    input: {
      productId: string;
      productName: string;
      customerName: string;
      customerPhone?: string | null;
      rating: number;
      comment: string;
    },
  ) {
    const rating = Math.min(5, Math.max(1, Math.round(input.rating)));
    return prisma.review.create({
      data: {
        productId: input.productId,
        productName: input.productName,
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone?.trim() || null,
        rating,
        comment: input.comment.trim(),
        status: 'PENDING',
      },
    });
  }

  updateReview(
    prisma: PrismaClient,
    id: string,
    input: { status?: string; adminReply?: string | null },
  ) {
    return prisma.review.update({
      where: { id },
      data: {
        ...(input.status ? { status: input.status } : {}),
        ...(input.adminReply !== undefined ? { adminReply: input.adminReply } : {}),
      },
    });
  }

  deleteReview(prisma: PrismaClient, id: string) {
    return prisma.review.delete({ where: { id } });
  }
}
