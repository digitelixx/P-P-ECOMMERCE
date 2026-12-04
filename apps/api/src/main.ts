import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { INestApplicationContext } from '@nestjs/common';
import { AppModule } from './app.module';
import { PrismaService } from './database/prisma.service';
import { AuthService, AuthTokenPayload } from './modules/auth/auth.service';
import { SettingsService } from './modules/settings/settings.service';
import { CatalogueService } from './modules/catalogue/catalogue.service';
import { OrdersService } from './modules/orders/orders.service';
import { Phase1Service } from './modules/orders/phase1.service';
import { Phase23Service } from './modules/orders/phase23.service';
import { CatalogueV2Service } from './modules/catalogue/catalogue-v2.service';

export interface Env {
  DB: D1Database;
  AUTH_SECRET?: string;
  ALLOWED_ORIGINS?: string;
  ENVIRONMENT?: string;
}

let cachedApp: INestApplicationContext | null = null;

async function getApp(): Promise<INestApplicationContext> {
  if (!cachedApp) {
    cachedApp = await NestFactory.createApplicationContext(AppModule, { logger: false });
  }
  return cachedApp;
}

function getCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin') || '';
  const allowed = (
    env.ALLOWED_ORIGINS ||
    'http://localhost:5173,http://127.0.0.1:5173,http://localhost:4321,http://127.0.0.1:4321,https://pnp-storefront.pages.dev,https://pnp-admin.pages.dev'
  )
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const isPagesPreview =
    /^https:\/\/[a-z0-9-]+\.pnp-(storefront|admin)\.pages\.dev$/.test(origin);
  const allowOrigin =
    allowed.includes(origin) || isPagesPreview ? origin : allowed[0] || '';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

function jsonResponse(data: unknown, status: number, corsHeaders: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders },
  });
}

async function authenticate(request: Request, authService: AuthService, secret: string): Promise<AuthTokenPayload | null> {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  return authService.verifyToken(token, secret);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const cors = getCorsHeaders(request, env);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    const secret = env.AUTH_SECRET || (env.ENVIRONMENT !== 'production' ? 'local-dev-only-secret-change-me' : '');
    if (!secret) {
      return jsonResponse({ error: 'Server auth configuration missing' }, 500, cors);
    }

    const app = await getApp();
    const prismaService = app.get(PrismaService);
    const authService = app.get(AuthService);
    const settingsService = app.get(SettingsService);
    const catalogueService = app.get(CatalogueService);
    const ordersService = app.get(OrdersService);
    const phase1Service = new Phase1Service();
    const phase23Service = new Phase23Service();
    const catalogueV2 = new CatalogueV2Service();
    const prisma = prismaService.createClient(env.DB);

    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (request.method === 'GET' && path === '/health') {
        return jsonResponse({ status: 'ok', hasDbBinding: Boolean(env.DB) }, 200, cors);
      }

      if (request.method === 'GET' && path.startsWith('/storefront/media/')) {
        const key = decodeURIComponent(path.replace('/storefront/media/', ''));
        const r2 = (env as { R2_BUCKET?: { get: (k: string) => Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string } } | null> } }).R2_BUCKET;
        if (!r2) return jsonResponse({ error: 'R2 storage not configured' }, 404, cors);
        const obj = await r2.get(key);
        if (!obj) return jsonResponse({ error: 'Media not found' }, 404, cors);
        return new Response(obj.body, {
          status: 200,
          headers: {
            'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream',
            'Cache-Control': 'public, max-age=3600',
            ...cors,
          },
        });
      }

      if (request.method === 'GET' && path === '/storefront/catalogue') {
        const settings = await settingsService.getSettings(prisma);
        const [superCategories, categories, series, rawProducts, variants] = await Promise.all([
          settings.superCategoryEnabled ? catalogueService.listSuperCategories(prisma, true) : Promise.resolve([]),
          settings.categoryEnabled ? catalogueService.listCategories(prisma, true) : Promise.resolve([]),
          settings.seriesEnabled ? catalogueService.listSeries(prisma, true) : Promise.resolve([]),
          prisma.product.findMany({
            where: { isActive: true, deletedAt: null },
            include: {
              brand: { select: { id: true, name: true, slug: true } },
              media: { where: { deletedAt: null }, orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
              attributeValues: { include: { attribute: { select: { name: true, type: true } }, option: { select: { value: true } } } },
            },
            orderBy: { createdAt: 'desc' },
          }),
          settings.variantEnabled ? catalogueService.listVariants(prisma, true) : Promise.resolve([]),
        ]);
        const products = rawProducts.map(({ costPricePaise: _cost, deletedAt: _del, ...pub }) => pub);
        let parsedPay: {
          gatewayProvider?: string;
          upiId?: string;
          qrImageUrl?: string;
          bankDetails?: string;
          whatsappNumber?: string;
        } = {};
        if (settings.paymentConfig) {
          try {
            parsedPay = JSON.parse(settings.paymentConfig);
          } catch { /* ignore */ }
        }
        return jsonResponse(
          {
            modules: {
              superCategoryEnabled: settings.superCategoryEnabled,
              categoryEnabled: settings.categoryEnabled,
              seriesEnabled: settings.seriesEnabled,
              variantEnabled: settings.variantEnabled,
            },
            currency: {
              code: settings.defaultCurrencyCode,
              precision: settings.currencyPrecision,
            },
            payment: {
              onlinePaymentEnabled: settings.onlinePaymentEnabled,
              codEnabled: settings.codEnabled,
              manualUpiEnabled: settings.manualUpiEnabled,
              whatsappOrderEnabled: settings.whatsappOrderEnabled,
              couponsEnabled: settings.couponsEnabled,
              gatewayProvider: parsedPay.gatewayProvider || null,
              upiId: parsedPay.upiId || null,
              qrImageUrl: parsedPay.qrImageUrl || null,
              bankDetails: parsedPay.bankDetails || null,
              whatsappNumber: parsedPay.whatsappNumber || null,
            },
            superCategories,
            categories,
            series,
            products,
            variants,
          },
          200,
          cors,
        );
      }

      if (request.method === 'POST' && path === '/storefront/orders') {
        const body = (await request.json().catch(() => ({}))) as {
          customerName?: string;
          customerPhone?: string;
          customerEmail?: string | null;
          shippingAddress?: string;
          paymentMethod?: 'COD' | 'MANUAL_UPI' | 'ONLINE' | 'WHATSAPP';
          utrNumber?: string | null;
          couponCode?: string | null;
          items?: { productId: string; variantId?: string | null; quantity: number }[];
        };
        if (!body.customerName?.trim() || !body.customerPhone?.trim() || !body.shippingAddress?.trim()) {
          return jsonResponse({ error: 'Name, phone, and shipping address are required' }, 400, cors);
        }
        const settings = await settingsService.getSettings(prisma);
        const method = body.paymentMethod;
        if (
          (method === 'COD' && !settings.codEnabled) ||
          (method === 'MANUAL_UPI' && !settings.manualUpiEnabled) ||
          (method === 'ONLINE' && !settings.onlinePaymentEnabled) ||
          (method === 'WHATSAPP' && !settings.whatsappOrderEnabled) ||
          !method
        ) {
          return jsonResponse({ error: 'Selected payment method is not enabled' }, 403, cors);
        }
        if (method === 'MANUAL_UPI' && !body.utrNumber?.trim()) {
          return jsonResponse({ error: 'UTR / Transaction Reference is required for Manual UPI' }, 400, cors);
        }
        const order = await ordersService.createOrder(prisma, {
          customerName: body.customerName,
          customerPhone: body.customerPhone,
          customerEmail: body.customerEmail,
          shippingAddress: body.shippingAddress,
          paymentMethod: method,
          utrNumber: body.utrNumber,
          couponCode: body.couponCode,
          items: body.items || [],
        });
        return jsonResponse(order, 201, cors);
      }

      if (request.method === 'POST' && path === '/storefront/returns') {
        const settings = await settingsService.getSettings(prisma);
        if (!settings.returnEnabled) {
          return jsonResponse({ error: 'Return Management is disabled' }, 403, cors);
        }
        const body = (await request.json().catch(() => ({}))) as {
          orderNumber?: string;
          customerPhone?: string;
          productName?: string;
          reason?: string;
        };
        if (!body.orderNumber?.trim() || !body.customerPhone?.trim() || !body.reason?.trim()) {
          return jsonResponse({ error: 'Order #, phone, and reason are required' }, 400, cors);
        }
        return jsonResponse(
          await ordersService.createReturn(prisma, {
            orderNumber: body.orderNumber,
            customerPhone: body.customerPhone,
            productName: body.productName,
            reason: body.reason,
          }),
          201,
          cors,
        );
      }

      if (path === '/returns' || path.startsWith('/returns/')) {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        if (session.role !== 'SUPER_ADMIN' && session.role !== 'ADMIN') {
          return jsonResponse({ error: 'Forbidden' }, 403, cors);
        }
        const settings = await settingsService.getSettings(prisma);
        if (!settings.returnEnabled) {
          return jsonResponse({ error: 'Return Management is disabled' }, 403, cors);
        }
        if (request.method === 'GET' && path === '/returns') {
          return jsonResponse(await ordersService.listReturns(prisma), 200, cors);
        }
        const id = path.split('/')[2];
        if (request.method === 'PATCH' && id) {
          const body = (await request.json().catch(() => ({}))) as {
            status?: string;
            adminNotes?: string | null;
            resellable?: boolean;
          };
          if (!body.status && body.adminNotes === undefined) {
            return jsonResponse({ error: 'status or adminNotes is required' }, 400, cors);
          }
          if (body.resellable !== undefined && typeof body.resellable !== 'boolean') {
            return jsonResponse({ error: 'resellable must be a boolean' }, 400, cors);
          }
          return jsonResponse(
            await ordersService.updateReturnStatus(prisma, id, body.status, body.adminNotes, body.resellable === true),
            200,
            cors,
          );
        }
      }

      if (request.method === 'POST' && path === '/storefront/coupons/validate') {
        const settings = await settingsService.getSettings(prisma);
        if (!settings.couponsEnabled) {
          return jsonResponse({ error: 'Coupons are disabled' }, 403, cors);
        }
        const body = (await request.json().catch(() => ({}))) as {
          code?: string;
          subtotalPaise?: number;
        };
        if (!body.code || typeof body.subtotalPaise !== 'number') {
          return jsonResponse({ error: 'code and subtotalPaise are required' }, 400, cors);
        }
        return jsonResponse(
          await phase1Service.validateCoupon(prisma, body.code, body.subtotalPaise),
          200,
          cors,
        );
      }

      if (path === '/coupons' || path.startsWith('/coupons/')) {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        if (session.role !== 'SUPER_ADMIN' && session.role !== 'ADMIN') {
          return jsonResponse({ error: 'Forbidden' }, 403, cors);
        }
        if (request.method === 'GET' && path === '/coupons') {
          return jsonResponse(await phase1Service.listCoupons(prisma), 200, cors);
        }
        if (request.method === 'POST' && path === '/coupons') {
          const body = (await request.json().catch(() => ({}))) as {
            code?: string;
            type?: string;
            value?: number;
            minOrderPaise?: number;
            maxDiscountPaise?: number | null;
            usageLimit?: number | null;
            expiresAt?: string | null;
            isActive?: boolean;
          };
          if (!body.code || typeof body.value !== 'number') {
            return jsonResponse({ error: 'code and value are required' }, 400, cors);
          }
          return jsonResponse(
            await phase1Service.createCoupon(prisma, {
              code: body.code,
              type: body.type ?? 'PERCENT',
              value: body.value,
              minOrderPaise: body.minOrderPaise,
              maxDiscountPaise: body.maxDiscountPaise,
              usageLimit: body.usageLimit,
              expiresAt: body.expiresAt,
              isActive: body.isActive,
            }),
            201,
            cors,
          );
        }
        const id = path.split('/')[2];
        if (request.method === 'PATCH' && id) {
          const body = (await request.json().catch(() => ({}))) as {
            isActive?: boolean;
            usageLimit?: number | null;
            expiresAt?: string | null;
          };
          return jsonResponse(await phase1Service.updateCoupon(prisma, id, body), 200, cors);
        }
        if (request.method === 'DELETE' && id) {
          return jsonResponse(await phase1Service.deleteCoupon(prisma, id), 200, cors);
        }
      }

      if (request.method === 'GET' && path === '/analytics') {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        if (session.role !== 'SUPER_ADMIN' && session.role !== 'ADMIN') {
          return jsonResponse({ error: 'Forbidden' }, 403, cors);
        }
        const range = url.searchParams.get('range') || '30d';
        return jsonResponse(await phase1Service.getAnalytics(prisma, range), 200, cors);
      }

      if (path === '/storefront/reviews') {
        if (request.method === 'GET') {
          const productId = url.searchParams.get('productId');
          if (!productId) return jsonResponse({ error: 'productId is required' }, 400, cors);
          return jsonResponse(await phase1Service.listStorefrontReviews(prisma, productId), 200, cors);
        }
        if (request.method === 'POST') {
          const body = (await request.json().catch(() => ({}))) as {
            productId?: string;
            productName?: string;
            customerName?: string;
            customerPhone?: string;
            rating?: number;
            comment?: string;
          };
          if (!body.productId || !body.productName || !body.customerName || !body.rating || !body.comment) {
            return jsonResponse(
              { error: 'productId, productName, customerName, rating, and comment are required' },
              400,
              cors,
            );
          }
          return jsonResponse(
            await phase1Service.createStorefrontReview(prisma, {
              productId: body.productId,
              productName: body.productName,
              customerName: body.customerName,
              customerPhone: body.customerPhone,
              rating: body.rating,
              comment: body.comment,
            }),
            201,
            cors,
          );
        }
      }

      if (path === '/reviews' || path.startsWith('/reviews/')) {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        if (session.role !== 'SUPER_ADMIN' && session.role !== 'ADMIN') {
          return jsonResponse({ error: 'Forbidden' }, 403, cors);
        }
        if (request.method === 'GET' && path === '/reviews') {
          return jsonResponse(await phase1Service.listReviews(prisma), 200, cors);
        }
        const id = path.split('/')[2];
        if (request.method === 'PATCH' && id) {
          const body = (await request.json().catch(() => ({}))) as {
            status?: string;
            adminReply?: string | null;
          };
          return jsonResponse(await phase1Service.updateReview(prisma, id, body), 200, cors);
        }
        if (request.method === 'DELETE' && id) {
          return jsonResponse(await phase1Service.deleteReview(prisma, id), 200, cors);
        }
      }

      // ── Phase 2: Wishlist ─────────────────────────────────────────────────
      if (request.method === 'POST' && path === '/storefront/wishlist/track') {
        const settings = await settingsService.getSettings(prisma);
        if (!settings.wishlistEnabled) return jsonResponse({ error: 'Wishlist is disabled' }, 403, cors);
        const body = (await request.json().catch(() => ({}))) as { productId?: string; action?: 'add' | 'remove' };
        if (!body.productId || (body.action !== 'add' && body.action !== 'remove')) {
          return jsonResponse({ error: 'productId and action (add|remove) are required' }, 400, cors);
        }
        return jsonResponse(await phase23Service.trackWishlist(prisma, body.productId, body.action), 200, cors);
      }

      if (request.method === 'GET' && path === '/wishlist/top') {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        if (session.role !== 'SUPER_ADMIN' && session.role !== 'ADMIN') {
          return jsonResponse({ error: 'Forbidden' }, 403, cors);
        }
        return jsonResponse(await phase23Service.listTopWishlisted(prisma), 200, cors);
      }

      // ── Phase 2: CMS (Banners & Pages) ────────────────────────────────────
      if (request.method === 'GET' && path === '/storefront/cms/banners') {
        return jsonResponse(await phase23Service.listBanners(prisma, true), 200, cors);
      }

      if (request.method === 'GET' && path === '/storefront/cms/pages') {
        const slug = url.searchParams.get('slug');
        if (slug) {
          const page = await phase23Service.getPageBySlug(prisma, slug);
          if (!page || !page.isActive) return jsonResponse({ error: 'Page not found' }, 404, cors);
          return jsonResponse(page, 200, cors);
        }
        return jsonResponse(await phase23Service.listPages(prisma, true), 200, cors);
      }

      if (path.startsWith('/cms/')) {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        if (session.role !== 'SUPER_ADMIN' && session.role !== 'ADMIN') {
          return jsonResponse({ error: 'Forbidden' }, 403, cors);
        }
        if (path === '/cms/banners' || path.startsWith('/cms/banners/')) {
          if (request.method === 'GET' && path === '/cms/banners') {
            return jsonResponse(await phase23Service.listBanners(prisma, false), 200, cors);
          }
          if (request.method === 'POST' && path === '/cms/banners') {
            const body = (await request.json().catch(() => ({}))) as {
              title?: string;
              subtitle?: string;
              imageUrl?: string;
              linkUrl?: string;
              sortOrder?: number;
              isActive?: boolean;
            };
            if (!body.title || !body.imageUrl) {
              return jsonResponse({ error: 'title and imageUrl are required' }, 400, cors);
            }
            return jsonResponse(
              await phase23Service.createBanner(prisma, {
                title: body.title,
                subtitle: body.subtitle,
                imageUrl: body.imageUrl,
                linkUrl: body.linkUrl,
                sortOrder: body.sortOrder,
                isActive: body.isActive,
              }),
              201,
              cors,
            );
          }
          const id = path.split('/')[3];
          if (request.method === 'PATCH' && id) {
            const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
            return jsonResponse(await phase23Service.updateBanner(prisma, id, body), 200, cors);
          }
          if (request.method === 'DELETE' && id) {
            return jsonResponse(await phase23Service.deleteBanner(prisma, id), 200, cors);
          }
        }
        if (path === '/cms/pages' || path.startsWith('/cms/pages/')) {
          if (request.method === 'GET' && path === '/cms/pages') {
            return jsonResponse(await phase23Service.listPages(prisma, false), 200, cors);
          }
          if (request.method === 'POST' && path === '/cms/pages') {
            const body = (await request.json().catch(() => ({}))) as {
              slug?: string;
              title?: string;
              content?: string;
              isActive?: boolean;
            };
            if (!body.slug || !body.title || !body.content) {
              return jsonResponse({ error: 'slug, title, and content are required' }, 400, cors);
            }
            return jsonResponse(
              await phase23Service.createPage(prisma, {
                slug: body.slug,
                title: body.title,
                content: body.content,
                isActive: body.isActive,
              }),
              201,
              cors,
            );
          }
          const id = path.split('/')[3];
          if (request.method === 'PATCH' && id) {
            const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
            return jsonResponse(await phase23Service.updatePage(prisma, id, body), 200, cors);
          }
          if (request.method === 'DELETE' && id) {
            return jsonResponse(await phase23Service.deletePage(prisma, id), 200, cors);
          }
        }
      }

      // ── Phase 3: Customer Support ─────────────────────────────────────────
      if (request.method === 'POST' && path === '/storefront/support') {
        const body = (await request.json().catch(() => ({}))) as {
          customerName?: string;
          customerContact?: string;
          orderNumber?: string;
          category?: string;
          message?: string;
        };
        if (!body.customerName || !body.customerContact || !body.message) {
          return jsonResponse({ error: 'customerName, customerContact, and message are required' }, 400, cors);
        }
        return jsonResponse(
          await phase23Service.createTicket(prisma, {
            customerName: body.customerName,
            customerContact: body.customerContact,
            orderNumber: body.orderNumber,
            category: body.category,
            message: body.message,
          }),
          201,
          cors,
        );
      }

      if (path === '/support' || path.startsWith('/support/')) {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        if (session.role !== 'SUPER_ADMIN' && session.role !== 'ADMIN') {
          return jsonResponse({ error: 'Forbidden' }, 403, cors);
        }
        if (request.method === 'GET' && path === '/support') {
          return jsonResponse(await phase23Service.listTickets(prisma), 200, cors);
        }
        const id = path.split('/')[2];
        if (request.method === 'PATCH' && id) {
          const body = (await request.json().catch(() => ({}))) as { status?: string; adminNotes?: string | null };
          return jsonResponse(await phase23Service.updateTicket(prisma, id, body), 200, cors);
        }
      }

      // ── Phase 3: Notifications ────────────────────────────────────────────
      if (path.startsWith('/notifications/')) {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        if (session.role !== 'SUPER_ADMIN' && session.role !== 'ADMIN') {
          return jsonResponse({ error: 'Forbidden' }, 403, cors);
        }
        if (request.method === 'GET' && path === '/notifications/logs') {
          return jsonResponse(await phase23Service.listNotificationLogs(prisma), 200, cors);
        }
        if (request.method === 'PATCH' && path === '/notifications/config') {
          const body = (await request.json().catch(() => ({}))) as { notificationConfig?: string };
          return jsonResponse(
            await settingsService.updateSettings(prisma, { notificationConfig: body.notificationConfig ?? null }),
            200,
            cors,
          );
        }
        if (request.method === 'POST' && path === '/notifications/test') {
          const body = (await request.json().catch(() => ({}))) as { channel?: string; recipient?: string };
          return jsonResponse(
            await phase23Service.logNotification(prisma, {
              channel: body.channel || 'EMAIL',
              recipient: body.recipient || 'test@example.com',
              event: 'TEST_ALERT',
              status: 'SENT',
            }),
            201,
            cors,
          );
        }
      }

      if (request.method === 'POST' && path === '/inventory/backfill') {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        if (session.role !== 'SUPER_ADMIN' && session.role !== 'ADMIN') {
          return jsonResponse({ error: 'Forbidden' }, 403, cors);
        }
        return jsonResponse(await catalogueV2.backfillInventory(prisma), 200, cors);
      }

      if (request.method === 'GET' && path === '/inventory') {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        if (session.role !== 'SUPER_ADMIN' && session.role !== 'ADMIN') {
          return jsonResponse({ error: 'Forbidden' }, 403, cors);
        }
        return jsonResponse(await catalogueService.listInventory(prisma), 200, cors);
      }

      if (request.method === 'PATCH' && path === '/inventory/adjust') {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        if (session.role !== 'SUPER_ADMIN' && session.role !== 'ADMIN') {
          return jsonResponse({ error: 'Forbidden' }, 403, cors);
        }
        const body = (await request.json().catch(() => ({}))) as {
          type?: 'product' | 'variant';
          id?: string;
          stock?: number;
        };
        if (!body.type || !body.id || typeof body.stock !== 'number') {
          return jsonResponse({ error: 'type, id, and stock are required' }, 400, cors);
        }
        return jsonResponse(
          await catalogueService.adjustInventory(prisma, body.type, body.id, body.stock),
          200,
          cors,
        );
      }

      if (request.method === 'GET' && path === '/customers') {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        if (session.role !== 'SUPER_ADMIN' && session.role !== 'ADMIN') {
          return jsonResponse({ error: 'Forbidden' }, 403, cors);
        }
        return jsonResponse(await ordersService.listCustomers(prisma), 200, cors);
      }

      if (path === '/orders' || path.startsWith('/orders/')) {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        if (session.role !== 'SUPER_ADMIN' && session.role !== 'ADMIN') {
          return jsonResponse({ error: 'Forbidden' }, 403, cors);
        }
        if (request.method === 'GET' && path === '/orders') {
          return jsonResponse(await ordersService.listOrders(prisma), 200, cors);
        }
        const id = path.split('/')[2];
        if (request.method === 'PATCH' && id) {
          const body = (await request.json().catch(() => ({}))) as {
            orderStatus?: string;
            paymentStatus?: string;
            trackingNumber?: string | null;
            notes?: string | null;
          };
          return jsonResponse(await ordersService.updateOrder(prisma, id, body), 200, cors);
        }
      }

      if (request.method === 'POST' && path === '/auth/setup-super-admin') {
        const existing = await prisma.user.findFirst({ where: { role: 'SUPER_ADMIN' } });
        if (existing) {
          return jsonResponse({ error: 'Super Admin already initialized' }, 409, cors);
        }
        const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
        const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
        const password = typeof body.password === 'string' ? body.password : '';
        if (!email || password.length < 8) {
          return jsonResponse({ error: 'Valid email and password (min 8 chars) required' }, 400, cors);
        }
        const passwordHash = await authService.hashPassword(password);
        const user = await prisma.user.create({
          data: { email, passwordHash, role: 'SUPER_ADMIN' },
          select: { id: true, email: true, role: true },
        });
        const token = await authService.signToken({ sub: user.id, email: user.email, role: 'SUPER_ADMIN' }, secret);
        return jsonResponse({ user, token }, 201, cors);
      }

      if (request.method === 'POST' && path === '/auth/login') {
        const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
        const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
        const password = typeof body.password === 'string' ? body.password : '';
        if (!email || !password) {
          return jsonResponse({ error: 'Email and password are required' }, 400, cors);
        }
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !(await authService.verifyPassword(password, user.passwordHash))) {
          return jsonResponse({ error: 'Invalid credentials' }, 401, cors);
        }
        const role = user.role as 'SUPER_ADMIN' | 'ADMIN' | 'CUSTOMER';
        const token = await authService.signToken({ sub: user.id, email: user.email, role }, secret);
        return jsonResponse({ user: { id: user.id, email: user.email, role }, token }, 200, cors);
      }

      if (request.method === 'GET' && path === '/auth/me') {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        return jsonResponse({ user: { id: session.sub, email: session.email, role: session.role } }, 200, cors);
      }

      if (request.method === 'GET' && path === '/settings') {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        if (session.role !== 'SUPER_ADMIN' && session.role !== 'ADMIN') {
          return jsonResponse({ error: 'Forbidden' }, 403, cors);
        }
        const settings = await settingsService.getSettings(prisma);
        return jsonResponse(settings, 200, cors);
      }

      if (request.method === 'PATCH' && path === '/settings/payment-config') {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        if (session.role !== 'SUPER_ADMIN' && session.role !== 'ADMIN') {
          return jsonResponse({ error: 'Forbidden' }, 403, cors);
        }
        const body = (await request.json().catch(() => ({}))) as { paymentConfig?: string | null };
        const updated = await settingsService.updateSettings(prisma, {
          paymentConfig: body.paymentConfig ?? null,
        });
        return jsonResponse(updated, 200, cors);
      }

      if (request.method === 'PATCH' && path === '/settings') {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        if (session.role !== 'SUPER_ADMIN') {
          return jsonResponse({ error: 'Forbidden: Super Admin only' }, 403, cors);
        }
        const body = (await request.json().catch(() => ({}))) as {
          superCategoryEnabled?: boolean;
          categoryEnabled?: boolean;
          seriesEnabled?: boolean;
          variantEnabled?: boolean;
          paymentEnabled?: boolean;
          onlinePaymentEnabled?: boolean;
          codEnabled?: boolean;
          manualUpiEnabled?: boolean;
          whatsappOrderEnabled?: boolean;
          returnEnabled?: boolean;
          couponsEnabled?: boolean;
          wishlistEnabled?: boolean;
          notificationsEnabled?: boolean;
          notificationConfig?: string | null;
          defaultCurrencyCode?: string;
          currencyPrecision?: number;
          reviewsEnabled?: boolean;
          cmsEnabled?: boolean;
          supportEnabled?: boolean;
          taxEnabled?: boolean;
          gstNumber?: string | null;
          allowBackorders?: boolean;
          lowStockThreshold?: number;
          defaultReturnWindowDays?: number;
          variantTemplates?: string | null;
        };
        const updated = await settingsService.updateSettings(prisma, {
          superCategoryEnabled: body.superCategoryEnabled,
          categoryEnabled: body.categoryEnabled,
          seriesEnabled: body.seriesEnabled,
          variantEnabled: body.variantEnabled,
          paymentEnabled: body.paymentEnabled,
          onlinePaymentEnabled: body.onlinePaymentEnabled,
          codEnabled: body.codEnabled,
          manualUpiEnabled: body.manualUpiEnabled,
          whatsappOrderEnabled: body.whatsappOrderEnabled,
          returnEnabled: body.returnEnabled,
          couponsEnabled: body.couponsEnabled,
          wishlistEnabled: body.wishlistEnabled,
          notificationsEnabled: body.notificationsEnabled,
          notificationConfig: body.notificationConfig,
          defaultCurrencyCode: body.defaultCurrencyCode,
          currencyPrecision: body.currencyPrecision,
          reviewsEnabled: body.reviewsEnabled,
          cmsEnabled: body.cmsEnabled,
          supportEnabled: body.supportEnabled,
          taxEnabled: body.taxEnabled,
          gstNumber: body.gstNumber,
          allowBackorders: body.allowBackorders,
          lowStockThreshold: body.lowStockThreshold,
          defaultReturnWindowDays: body.defaultReturnWindowDays,
          variantTemplates: body.variantTemplates,
        });
        return jsonResponse(updated, 200, cors);
      }

      if (request.method === 'POST' && path === '/auth/setup-admin') {
        const existing = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
        if (existing) {
          return jsonResponse({ error: 'Admin already initialized' }, 409, cors);
        }
        const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
        const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
        const password = typeof body.password === 'string' ? body.password : '';
        if (!email || password.length < 8) {
          return jsonResponse({ error: 'Valid email and password (min 8 chars) required' }, 400, cors);
        }
        const passwordHash = await authService.hashPassword(password);
        const user = await prisma.user.create({
          data: { email, passwordHash, role: 'ADMIN' },
          select: { id: true, email: true, role: true },
        });
        const token = await authService.signToken({ sub: user.id, email: user.email, role: 'ADMIN' }, secret);
        return jsonResponse({ user, token }, 201, cors);
      }

      if (path.startsWith('/catalogue/')) {
        const session = await authenticate(request, authService, secret);
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, cors);
        if (session.role !== 'SUPER_ADMIN' && session.role !== 'ADMIN') {
          return jsonResponse({ error: 'Forbidden' }, 403, cors);
        }

        const settings = await settingsService.getSettings(prisma);
        const segments = path.split('/').filter(Boolean); // ['catalogue', resource, id?]
        const resource = segments[1];
        const id = segments[2];

        if (resource === 'brands') {
          if (request.method === 'GET' && !id) return jsonResponse(await catalogueV2.listBrands(prisma), 200, cors);
          if (request.method === 'POST' && !id) {
            const body = (await request.json().catch(() => ({}))) as { name?: string; description?: string; logoKey?: string };
            if (!body.name) return jsonResponse({ error: 'name is required' }, 400, cors);
            return jsonResponse(await catalogueV2.createBrand(prisma, { name: body.name, description: body.description, logoKey: body.logoKey }), 201, cors);
          }
          if (request.method === 'PATCH' && id) {
            const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
            return jsonResponse(await catalogueV2.updateBrand(prisma, id, body), 200, cors);
          }
          if (request.method === 'DELETE' && id) {
            return jsonResponse(await catalogueV2.deleteBrand(prisma, id), 200, cors);
          }
        }

        if (resource === 'attributes') {
          if (request.method === 'GET' && !id) return jsonResponse(await catalogueV2.listAttributes(prisma), 200, cors);
          if (request.method === 'POST' && !id) {
            const body = (await request.json().catch(() => ({}))) as { name?: string; code?: string; type?: string; isFilterable?: boolean; isRequired?: boolean; options?: string[] };
            if (!body.name) return jsonResponse({ error: 'name is required' }, 400, cors);
            return jsonResponse(await catalogueV2.createAttribute(prisma, { name: body.name, code: body.code, type: body.type, isFilterable: body.isFilterable, isRequired: body.isRequired, options: body.options }), 201, cors);
          }
          if (request.method === 'PATCH' && id) {
            const body = (await request.json().catch(() => ({}))) as { name?: string; type?: string; isFilterable?: boolean; isRequired?: boolean };
            return jsonResponse(await catalogueV2.updateAttribute(prisma, id, body), 200, cors);
          }
          if (request.method === 'POST' && id && segments[3] === 'options') {
            const body = (await request.json().catch(() => ({}))) as { value?: string; sortOrder?: number };
            if (!body.value) return jsonResponse({ error: 'value is required' }, 400, cors);
            return jsonResponse(await catalogueV2.addAttributeOption(prisma, id, body.value, body.sortOrder), 201, cors);
          }
          if (request.method === 'DELETE' && id === 'options' && segments[3]) {
            return jsonResponse(await catalogueV2.deleteAttributeOption(prisma, segments[3]), 200, cors);
          }
          if (request.method === 'DELETE' && id) {
            return jsonResponse(await catalogueV2.deleteAttribute(prisma, id), 200, cors);
          }
        }

        if (resource === 'products' && id && segments[3] === 'categories') {
          if (!settings.categoryEnabled) return jsonResponse({ error: 'Category module is disabled' }, 403, cors);
          if (request.method === 'GET') {
            return jsonResponse(await prisma.productCategory.findMany({ where: { productId: id }, select: { categoryId: true } }), 200, cors);
          }
          if (request.method === 'POST') {
            const body = (await request.json().catch(() => ({}))) as { categoryIds?: string[] };
            return jsonResponse(await catalogueV2.setProductCategories(prisma, id, body.categoryIds ?? []), 200, cors);
          }
        }

        if (resource === 'products' && id && segments[3] === 'series') {
          if (!settings.seriesEnabled) return jsonResponse({ error: 'Series module is disabled' }, 403, cors);
          if (request.method === 'GET') {
            return jsonResponse(await prisma.productSeries.findMany({ where: { productId: id }, select: { seriesId: true } }), 200, cors);
          }
          if (request.method === 'POST') {
            const body = (await request.json().catch(() => ({}))) as { seriesIds?: string[] };
            return jsonResponse(await catalogueV2.setProductSeries(prisma, id, body.seriesIds ?? []), 200, cors);
          }
        }

        if (resource === 'products' && id && segments[3] === 'attributes') {
          if (request.method === 'GET') {
            return jsonResponse(await prisma.productAttributeValue.findMany({ where: { productId: id }, select: { attributeId: true, valueText: true } }), 200, cors);
          }
          if (request.method === 'POST') {
            const body = (await request.json().catch(() => ({}))) as { values?: { attributeId: string; optionId?: string | null; valueText?: string | null }[] };
            return jsonResponse(await catalogueV2.setProductAttributes(prisma, id, body.values ?? []), 200, cors);
          }
        }

        if (resource === 'products' && id && segments[3] === 'relations') {
          if (request.method === 'GET') return jsonResponse(await catalogueV2.listProductRelations(prisma, id), 200, cors);
          if (request.method === 'POST') {
            const body = (await request.json().catch(() => ({}))) as { relatedProductId?: string; type?: string; sortOrder?: number };
            if (!body.relatedProductId) return jsonResponse({ error: 'relatedProductId is required' }, 400, cors);
            return jsonResponse(await catalogueV2.addProductRelation(prisma, { productId: id, relatedProductId: body.relatedProductId, type: body.type, sortOrder: body.sortOrder }), 201, cors);
          }
          if (request.method === 'DELETE' && segments[4]) {
            return jsonResponse(await catalogueV2.deleteProductRelation(prisma, segments[4]), 200, cors);
          }
        }

        if (resource === 'products' && id && segments[3] === 'bundle-items') {
          if (request.method === 'GET') return jsonResponse(await catalogueV2.listBundleItems(prisma, id), 200, cors);
          if (request.method === 'POST') {
            const body = (await request.json().catch(() => ({}))) as { componentProductId?: string; componentVariantId?: string; quantity?: number };
            if (!body.componentProductId) return jsonResponse({ error: 'componentProductId is required' }, 400, cors);
            return jsonResponse(await catalogueV2.addBundleItem(prisma, { bundleProductId: id, componentProductId: body.componentProductId, componentVariantId: body.componentVariantId, quantity: body.quantity }), 201, cors);
          }
          if (request.method === 'DELETE' && segments[4]) {
            return jsonResponse(await catalogueV2.deleteBundleItem(prisma, segments[4]), 200, cors);
          }
        }

        if (resource === 'products' && id && segments[3] === 'translations') {
          if (request.method === 'GET') return jsonResponse(await catalogueV2.listTranslations(prisma, id), 200, cors);
          if (request.method === 'POST') {
            const body = (await request.json().catch(() => ({}))) as { locale?: string; name?: string; shortDescription?: string; description?: string; metaTitle?: string; metaDescription?: string };
            if (!body.locale || !body.name) return jsonResponse({ error: 'locale and name are required' }, 400, cors);
            return jsonResponse(await catalogueV2.upsertTranslation(prisma, { productId: id, locale: body.locale, name: body.name, shortDescription: body.shortDescription, description: body.description, metaTitle: body.metaTitle, metaDescription: body.metaDescription }), 200, cors);
          }
        }

        if (resource === 'variants' && id && segments[3] === 'attributes' && request.method === 'POST') {
          if (!settings.variantEnabled) return jsonResponse({ error: 'Variant module is disabled' }, 403, cors);
          const body = (await request.json().catch(() => ({}))) as { values?: { attributeId: string; optionId?: string | null; valueText?: string | null }[] };
          return jsonResponse(await catalogueV2.setVariantAttributes(prisma, id, body.values ?? []), 200, cors);
        }

        if (resource === 'media') {
          if (request.method === 'POST' && id === 'upload') {
            const formData = await request.formData().catch(() => null);
            const file = formData?.get('file') as File | null;
            const productId = formData?.get('productId')?.toString();
            if (!file || !productId) {
              return jsonResponse({ error: 'file and productId are required' }, 400, cors);
            }
            const fileKey = `products/${productId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
            const r2 = (env as { R2_BUCKET?: { put: (k: string, v: ArrayBuffer, opts?: unknown) => Promise<unknown> } }).R2_BUCKET;
            if (r2) {
              await r2.put(fileKey, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
            }
            const media = await catalogueV2.addProductMedia(prisma, {
              productId,
              fileKey,
              fileType: file.type || 'application/octet-stream',
              altText: formData?.get('altText')?.toString() || file.name,
            });
            return jsonResponse(media, 201, cors);
          }
          if (request.method === 'GET' && !id) {
            const productId = url.searchParams.get('productId');
            if (!productId) return jsonResponse({ error: 'productId is required' }, 400, cors);
            return jsonResponse(await catalogueV2.listProductMedia(prisma, productId), 200, cors);
          }
          if (request.method === 'POST' && !id) {
            const body = (await request.json().catch(() => ({}))) as { productId?: string; variantId?: string; fileKey?: string; fileType?: string; altText?: string };
            if (!body.productId || !body.fileKey || !body.fileType) {
              return jsonResponse({ error: 'productId, fileKey, and fileType are required' }, 400, cors);
            }
            return jsonResponse(await catalogueV2.addProductMedia(prisma, { productId: body.productId, variantId: body.variantId, fileKey: body.fileKey, fileType: body.fileType, altText: body.altText }), 201, cors);
          }
          if (request.method === 'PATCH' && id) {
            const body = (await request.json().catch(() => ({}))) as { altText?: string | null; sortOrder?: number };
            return jsonResponse(await catalogueV2.updateProductMedia(prisma, id, body), 200, cors);
          }
          if (request.method === 'DELETE' && id) {
            return jsonResponse(await catalogueV2.deleteProductMedia(prisma, id), 200, cors);
          }
        }

        if (resource === 'super-categories') {
          if (!settings.superCategoryEnabled) {
            return jsonResponse({ error: 'Super Category module is disabled' }, 403, cors);
          }
          if (request.method === 'GET' && !id) return jsonResponse(await catalogueService.listSuperCategories(prisma), 200, cors);
          if (request.method === 'POST' && !id) {
            const body = (await request.json().catch(() => ({}))) as {
              name?: string;
              imageUrl?: string | null;
              isActive?: boolean;
              sortOrder?: number;
            };
            if (!body.name?.trim()) return jsonResponse({ error: 'Name is required' }, 400, cors);
            return jsonResponse(await catalogueService.createSuperCategory(prisma, body as { name: string }), 201, cors);
          }
          if (request.method === 'PATCH' && id) {
            const body = (await request.json().catch(() => ({}))) as {
              name?: string;
              imageUrl?: string | null;
              isActive?: boolean;
              sortOrder?: number;
            };
            if (!body.name?.trim()) return jsonResponse({ error: 'Name is required' }, 400, cors);
            return jsonResponse(await catalogueService.updateSuperCategory(prisma, id, body as { name: string }), 200, cors);
          }
          if (request.method === 'DELETE' && id) {
            await catalogueService.deleteSuperCategory(prisma, id);
            return jsonResponse({ deleted: true }, 200, cors);
          }
        }

        if (resource === 'categories') {
          if (!settings.categoryEnabled) {
            return jsonResponse({ error: 'Category module is disabled' }, 403, cors);
          }
          if (request.method === 'GET' && !id) return jsonResponse(await catalogueService.listCategories(prisma), 200, cors);
          if (request.method === 'POST' && !id) {
            const body = (await request.json().catch(() => ({}))) as {
              name?: string;
              superCategoryId?: string | null;
              imageUrl?: string | null;
              isActive?: boolean;
              sortOrder?: number;
            };
            if (!body.name?.trim()) return jsonResponse({ error: 'Name is required' }, 400, cors);
            return jsonResponse(await catalogueService.createCategory(prisma, body as { name: string }), 201, cors);
          }
          if (request.method === 'PATCH' && id) {
            const body = (await request.json().catch(() => ({}))) as {
              name?: string;
              superCategoryId?: string | null;
              imageUrl?: string | null;
              isActive?: boolean;
              sortOrder?: number;
            };
            if (!body.name?.trim()) return jsonResponse({ error: 'Name is required' }, 400, cors);
            return jsonResponse(await catalogueService.updateCategory(prisma, id, body as { name: string }), 200, cors);
          }
          if (request.method === 'DELETE' && id) {
            await catalogueService.deleteCategory(prisma, id);
            return jsonResponse({ deleted: true }, 200, cors);
          }
        }

        if (resource === 'series') {
          if (!settings.seriesEnabled) {
            return jsonResponse({ error: 'Series module is disabled' }, 403, cors);
          }
          if (request.method === 'GET' && !id) return jsonResponse(await catalogueService.listSeries(prisma), 200, cors);
          if (request.method === 'POST' && !id) {
            const body = (await request.json().catch(() => ({}))) as {
              name?: string;
              categoryId?: string | null;
              imageUrl?: string | null;
              isActive?: boolean;
              sortOrder?: number;
            };
            if (!body.name?.trim()) return jsonResponse({ error: 'Name is required' }, 400, cors);
            return jsonResponse(await catalogueService.createSeries(prisma, body as { name: string }), 201, cors);
          }
          if (request.method === 'PATCH' && id) {
            const body = (await request.json().catch(() => ({}))) as {
              name?: string;
              categoryId?: string | null;
              imageUrl?: string | null;
              isActive?: boolean;
              sortOrder?: number;
            };
            if (!body.name?.trim()) return jsonResponse({ error: 'Name is required' }, 400, cors);
            return jsonResponse(await catalogueService.updateSeries(prisma, id, body as { name: string }), 200, cors);
          }
          if (request.method === 'DELETE' && id) {
            await catalogueService.deleteSeries(prisma, id);
            return jsonResponse({ deleted: true }, 200, cors);
          }
        }

        if (resource === 'products') {
          if (request.method === 'GET' && !id) return jsonResponse(await catalogueService.listProducts(prisma), 200, cors);
          if (request.method === 'POST' && !id) {
            const body = (await request.json().catch(() => ({}))) as {
              name?: string;
              description?: string | null;
              imageUrl?: string | null;
              pricePaise?: number;
              compareAtPricePaise?: number | null;
              sku?: string | null;
              stock?: number;
              isActive?: boolean;
              categoryId?: string | null;
              seriesId?: string | null;
            };
            if (!body.name?.trim()) return jsonResponse({ error: 'Name is required' }, 400, cors);
            return jsonResponse(
              await catalogueService.createProduct(prisma, {
                ...(body as { name: string }),
                pricePaise: Number(body.pricePaise ?? 0),
              }),
              201,
              cors,
            );
          }
          if (request.method === 'PATCH' && id) {
            const body = (await request.json().catch(() => ({}))) as {
              name?: string;
              description?: string | null;
              imageUrl?: string | null;
              pricePaise?: number;
              compareAtPricePaise?: number | null;
              sku?: string | null;
              stock?: number;
              isActive?: boolean;
              categoryId?: string | null;
              seriesId?: string | null;
            };
            if (!body.name?.trim()) return jsonResponse({ error: 'Name is required' }, 400, cors);
            return jsonResponse(
              await catalogueService.updateProduct(prisma, id, {
                ...(body as { name: string }),
                pricePaise: Number(body.pricePaise ?? 0),
              }),
              200,
              cors,
            );
          }
          if (request.method === 'DELETE' && id) {
            await catalogueService.deleteProduct(prisma, id);
            return jsonResponse({ deleted: true }, 200, cors);
          }
        }

        if (resource === 'variants') {
          if (!settings.variantEnabled) {
            return jsonResponse({ error: 'Variant module is disabled' }, 403, cors);
          }
          if (request.method === 'GET' && !id) return jsonResponse(await catalogueService.listVariants(prisma), 200, cors);
          if (request.method === 'POST' && !id) {
            const body = (await request.json().catch(() => ({}))) as {
              productId?: string;
              name?: string;
              sku?: string;
              imageUrl?: string | null;
              pricePaise?: number;
              compareAtPricePaise?: number | null;
              stock?: number;
              isActive?: boolean;
            };
            if (!body.productId || !body.name?.trim() || !body.sku?.trim()) {
              return jsonResponse({ error: 'productId, name, and sku are required' }, 400, cors);
            }
            return jsonResponse(
              await catalogueService.createVariant(prisma, {
                ...(body as { productId: string; name: string; sku: string }),
                pricePaise: Number(body.pricePaise ?? 0),
                stock: Number(body.stock ?? 0),
              }),
              201,
              cors,
            );
          }
          if (request.method === 'PATCH' && id) {
            const body = (await request.json().catch(() => ({}))) as {
              productId?: string;
              name?: string;
              sku?: string;
              imageUrl?: string | null;
              pricePaise?: number;
              compareAtPricePaise?: number | null;
              stock?: number;
              isActive?: boolean;
            };
            if (!body.productId || !body.name?.trim() || !body.sku?.trim()) {
              return jsonResponse({ error: 'productId, name, and sku are required' }, 400, cors);
            }
            return jsonResponse(
              await catalogueService.updateVariant(prisma, id, {
                ...(body as { productId: string; name: string; sku: string }),
                pricePaise: Number(body.pricePaise ?? 0),
                stock: Number(body.stock ?? 0),
              }),
              200,
              cors,
            );
          }
          if (request.method === 'DELETE' && id) {
            await catalogueService.deleteVariant(prisma, id);
            return jsonResponse({ deleted: true }, 200, cors);
          }
        }
      }

      return jsonResponse({ error: 'Not Found' }, 404, cors);
    } catch (err: unknown) {
      console.error('API Error:', err);
      const status = (err as { status?: number })?.status;
      if (status && err instanceof Error) {
        return jsonResponse({ error: err.message }, status, cors);
      }
      const code = (err as { code?: string })?.code;
      if (code === 'P2002') {
        return jsonResponse({ error: 'An item with this name/slug or SKU already exists' }, 409, cors);
      }
      if (code === 'P2025') {
        return jsonResponse({ error: 'Item not found or already deleted' }, 404, cors);
      }
      const message =
        env.ENVIRONMENT !== 'production' && err instanceof Error
          ? err.message
          : 'Internal Server Error';
      return jsonResponse({ error: message }, 500, cors);
    }
  },
};
