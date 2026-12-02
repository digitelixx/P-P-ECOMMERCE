import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

export interface CreateOrderItemInput {
  productId: string;
  variantId?: string | null;
  quantity: number;
}

export interface CreateOrderInput {
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  shippingAddress: string;
  paymentMethod: 'COD' | 'MANUAL_UPI' | 'ONLINE' | 'WHATSAPP';
  utrNumber?: string | null;
  items: CreateOrderItemInput[];
}

@Injectable()
export class OrdersService {
  async listCustomers(prisma: PrismaClient) {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
    });
    const map = new Map<
      string,
      {
        customerName: string;
        customerPhone: string;
        customerEmail: string | null;
        shippingAddress: string;
        orderCount: number;
        totalSpentPaise: number;
        lastOrderAt: string;
      }
    >();
    for (const o of orders) {
      const key = o.customerPhone.trim();
      const existing = map.get(key);
      if (existing) {
        existing.orderCount += 1;
        existing.totalSpentPaise += o.totalPaise;
      } else {
        map.set(key, {
          customerName: o.customerName,
          customerPhone: o.customerPhone,
          customerEmail: o.customerEmail,
          shippingAddress: o.shippingAddress,
          orderCount: 1,
          totalSpentPaise: o.totalPaise,
          lastOrderAt: o.createdAt.toISOString(),
        });
      }
    }
    return Array.from(map.values());
  }

  listOrders(prisma: PrismaClient) {
    return prisma.order.findMany({
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createOrder(prisma: PrismaClient, input: CreateOrderInput) {
    if (!input.items || input.items.length === 0) {
      throw Object.assign(new Error('Cart is empty'), { status: 400 });
    }

    let totalPaise = 0;
    const resolvedItems: {
      productId: string;
      variantId: string | null;
      productName: string;
      variantName: string | null;
      unitPricePaise: number;
      quantity: number;
    }[] = [];

    for (const item of input.items) {
      const qty = Math.max(1, Math.floor(Number(item.quantity || 1)));
      const product = await prisma.product.findUnique({ where: { id: item.productId } });
      if (!product || !product.isActive) {
        throw Object.assign(new Error('One or more products are unavailable'), { status: 400 });
      }

      let unitPricePaise = product.pricePaise;
      let variantName: string | null = null;
      let variantId: string | null = null;

      if (item.variantId) {
        const variant = await prisma.variant.findUnique({ where: { id: item.variantId } });
        if (!variant || !variant.isActive || variant.productId !== product.id) {
          throw Object.assign(new Error('Selected variant is unavailable'), { status: 400 });
        }
        unitPricePaise = variant.pricePaise;
        variantName = variant.name;
        variantId = variant.id;
      }

      totalPaise += unitPricePaise * qty;
      resolvedItems.push({
        productId: product.id,
        variantId,
        productName: product.name,
        variantName,
        unitPricePaise,
        quantity: qty,
      });
    }

    const orderNumber = `ORD-${Date.now().toString().slice(-6)}`;
    const created = await prisma.order.create({
      data: {
        orderNumber,
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone.trim(),
        customerEmail: input.customerEmail?.trim() || null,
        shippingAddress: input.shippingAddress.trim(),
        paymentMethod: input.paymentMethod,
        utrNumber: input.utrNumber?.trim() || null,
        totalPaise,
        items: {
          create: resolvedItems,
        },
      },
      include: { items: true },
    });

    for (const item of resolvedItems) {
      if (item.variantId) {
        await prisma.variant.update({
          where: { id: item.variantId },
          data: { stock: { decrement: item.quantity } },
        });
      } else {
        await prisma.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }
    }

    return created;
  }

  async updateOrder(
    prisma: PrismaClient,
    id: string,
    input: { orderStatus?: string; paymentStatus?: string; trackingNumber?: string | null; notes?: string | null },
  ) {
    const existing = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!existing) {
      throw Object.assign(new Error('Order not found'), { status: 404 });
    }

    const data: {
      orderStatus?: string;
      paymentStatus?: string;
      trackingNumber?: string | null;
      notes?: string | null;
    } = {};
    if (input.orderStatus) data.orderStatus = input.orderStatus;
    if (input.paymentStatus) data.paymentStatus = input.paymentStatus;
    if (input.trackingNumber !== undefined) data.trackingNumber = input.trackingNumber?.trim() || null;
    if (input.notes !== undefined) data.notes = input.notes?.trim() || null;

    const updated = await prisma.order.update({
      where: { id },
      data,
      include: { items: true },
    });

    if (input.orderStatus === 'CANCELLED' && existing.orderStatus !== 'CANCELLED') {
      for (const item of existing.items) {
        if (item.variantId) {
          await prisma.variant.update({
            where: { id: item.variantId },
            data: { stock: { increment: item.quantity } },
          });
        } else {
          await prisma.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
    }

    return updated;
  }

  listReturns(prisma: PrismaClient) {
    return prisma.returnRequest.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async createReturn(
    prisma: PrismaClient,
    input: { orderNumber: string; customerPhone: string; productName?: string; reason: string },
  ) {
    const order = await prisma.order.findUnique({
      where: { orderNumber: input.orderNumber.trim() },
      include: { items: true },
    });
    if (!order || order.customerPhone.trim() !== input.customerPhone.trim()) {
      throw Object.assign(new Error('Order not found for this phone number'), { status: 404 });
    }
    if (order.orderStatus !== 'DELIVERED') {
      throw Object.assign(new Error('Returns are only allowed for DELIVERED orders'), { status: 400 });
    }

    const item =
      (input.productName
        ? order.items.find((i) => i.productName.toLowerCase() === input.productName!.trim().toLowerCase())
        : order.items[0]) || order.items[0];
    if (!item) {
      throw Object.assign(new Error('No items found in this order'), { status: 400 });
    }

    const product = await prisma.product.findUnique({ where: { id: item.productId } });
    if (product && !product.isReturnable) {
      throw Object.assign(new Error(`${item.productName} is marked as non-returnable`), { status: 400 });
    }

    return prisma.returnRequest.create({
      data: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        productId: item.productId,
        productName: item.productName,
        variantId: item.variantId,
        variantName: item.variantName,
        quantity: item.quantity,
        reason: input.reason.trim(),
      },
    });
  }

  async updateReturnStatus(
    prisma: PrismaClient,
    id: string,
    status?: string,
    adminNotes?: string | null,
  ) {
    const existing = await prisma.returnRequest.findUnique({ where: { id } });
    if (!existing) throw Object.assign(new Error('Return request not found'), { status: 404 });

    const nextStatus = status ?? existing.status;
    const updated = await prisma.returnRequest.update({
      where: { id },
      data: {
        ...(status !== undefined ? { status } : {}),
        ...(adminNotes !== undefined ? { adminNotes } : {}),
      },
    });

    if (nextStatus === 'REFUNDED' && existing.status !== 'REFUNDED') {
      if (existing.variantId) {
        await prisma.variant.update({
          where: { id: existing.variantId },
          data: { stock: { increment: existing.quantity } },
        });
      } else {
        await prisma.product.update({
          where: { id: existing.productId },
          data: { stock: { increment: existing.quantity } },
        });
      }
    }

    return updated;
  }
}
