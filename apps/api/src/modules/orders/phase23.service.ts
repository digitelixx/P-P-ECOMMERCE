import type { PrismaClient } from '@prisma/client';

export class Phase23Service {
  // ── Wishlist ──────────────────────────────────────────────────────────────
  async trackWishlist(prisma: PrismaClient, productId: string, action: 'add' | 'remove') {
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw Object.assign(new Error('Product not found'), { status: 404 });
    const next = action === 'add' ? product.wishlistCount + 1 : Math.max(0, product.wishlistCount - 1);
    return prisma.product.update({
      where: { id: productId },
      data: { wishlistCount: next },
      select: { id: true, name: true, wishlistCount: true },
    });
  }

  listTopWishlisted(prisma: PrismaClient) {
    return prisma.product.findMany({
      orderBy: [{ wishlistCount: 'desc' }, { createdAt: 'desc' }],
      select: { id: true, name: true, sku: true, stock: true, pricePaise: true, wishlistCount: true },
    });
  }

  // ── CMS Banners ───────────────────────────────────────────────────────────
  listBanners(prisma: PrismaClient, activeOnly = false) {
    return prisma.cmsBanner.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  createBanner(
    prisma: PrismaClient,
    input: { title: string; subtitle?: string | null; imageUrl: string; linkUrl?: string | null; sortOrder?: number; isActive?: boolean },
  ) {
    return prisma.cmsBanner.create({
      data: {
        title: input.title.trim(),
        subtitle: input.subtitle?.trim() || null,
        imageUrl: input.imageUrl.trim(),
        linkUrl: input.linkUrl?.trim() || null,
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
      },
    });
  }

  updateBanner(
    prisma: PrismaClient,
    id: string,
    input: { title?: string; subtitle?: string | null; imageUrl?: string; linkUrl?: string | null; sortOrder?: number; isActive?: boolean },
  ) {
    return prisma.cmsBanner.update({ where: { id }, data: input });
  }

  deleteBanner(prisma: PrismaClient, id: string) {
    return prisma.cmsBanner.delete({ where: { id } });
  }

  // ── CMS Pages ─────────────────────────────────────────────────────────────
  listPages(prisma: PrismaClient, activeOnly = false) {
    return prisma.cmsPage.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      orderBy: { createdAt: 'desc' },
    });
  }

  getPageBySlug(prisma: PrismaClient, slug: string) {
    return prisma.cmsPage.findUnique({ where: { slug } });
  }

  createPage(
    prisma: PrismaClient,
    input: { slug: string; title: string; content: string; isActive?: boolean },
  ) {
    const slug = input.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    return prisma.cmsPage.create({
      data: {
        slug,
        title: input.title.trim(),
        content: input.content,
        isActive: input.isActive ?? true,
      },
    });
  }

  updatePage(
    prisma: PrismaClient,
    id: string,
    input: { title?: string; content?: string; isActive?: boolean },
  ) {
    return prisma.cmsPage.update({ where: { id }, data: input });
  }

  deletePage(prisma: PrismaClient, id: string) {
    return prisma.cmsPage.delete({ where: { id } });
  }

  // ── Support Tickets ───────────────────────────────────────────────────────
  listTickets(prisma: PrismaClient) {
    return prisma.supportTicket.findMany({ orderBy: { createdAt: 'desc' } });
  }

  createTicket(
    prisma: PrismaClient,
    input: { customerName: string; customerContact: string; orderNumber?: string | null; category?: string; message: string },
  ) {
    return prisma.supportTicket.create({
      data: {
        customerName: input.customerName.trim(),
        customerContact: input.customerContact.trim(),
        orderNumber: input.orderNumber?.trim() || null,
        category: input.category?.trim() || 'General',
        message: input.message.trim(),
        status: 'OPEN',
      },
    });
  }

  updateTicket(
    prisma: PrismaClient,
    id: string,
    input: { status?: string; adminNotes?: string | null },
  ) {
    return prisma.supportTicket.update({
      where: { id },
      data: {
        ...(input.status ? { status: input.status } : {}),
        ...(input.adminNotes !== undefined ? { adminNotes: input.adminNotes } : {}),
      },
    });
  }

  // ── Notifications ─────────────────────────────────────────────────────────
  listNotificationLogs(prisma: PrismaClient) {
    return prisma.notificationLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
  }

  logNotification(
    prisma: PrismaClient,
    input: { channel: string; recipient: string; event: string; status: string; error?: string | null },
  ) {
    return prisma.notificationLog.create({ data: input });
  }
}
