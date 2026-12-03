const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8787';

export interface AuthUser {
  id: string;
  email: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'CUSTOMER';
}

export interface ModuleSettings {
  superCategoryEnabled: boolean;
  categoryEnabled: boolean;
  seriesEnabled: boolean;
  variantEnabled: boolean;
  paymentEnabled: boolean;
  onlinePaymentEnabled: boolean;
  codEnabled: boolean;
  manualUpiEnabled: boolean;
  whatsappOrderEnabled: boolean;
  returnEnabled: boolean;
  couponsEnabled: boolean;
  wishlistEnabled: boolean;
  notificationsEnabled: boolean;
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
  paymentConfig?: string | null;
  variantTemplates?: string | null;
  updatedAt: string;
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function setupSuperAdmin(email: string, password: string) {
  return request<{ user: AuthUser; token: string }>('/auth/setup-super-admin', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function setupAdmin(email: string, password: string) {
  return request<{ user: AuthUser; token: string }>('/auth/setup-admin', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function login(email: string, password: string) {
  return request<{ user: AuthUser; token: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function fetchMe(token: string) {
  return request<{ user: AuthUser }>('/auth/me', {}, token);
}

export function fetchSettings(token: string) {
  return request<ModuleSettings>('/settings', {}, token);
}

export function updateSettings(
  token: string,
  payload: Partial<Omit<ModuleSettings, 'updatedAt'>>,
) {
  return request<ModuleSettings>(
    '/settings',
    { method: 'PATCH', body: JSON.stringify(payload) },
    token,
  );
}

export function updatePaymentConfig(token: string, paymentConfig: string) {
  return request<ModuleSettings>(
    '/settings/payment-config',
    { method: 'PATCH', body: JSON.stringify({ paymentConfig }) },
    token,
  );
}

export interface CatalogueItem {
  id: string;
  name: string;
  slug?: string;
  description?: string | null;
  specs?: string | null;
  imageUrl?: string | null;
  images?: string | null;
  pricePaise?: number;
  compareAtPricePaise?: number | null;
  sku?: string | null;
  attributes?: string | null;
  stock?: number;
  isReturnable?: boolean;
  returnWindowDays?: number;
  isActive?: boolean;
  sortOrder?: number;
  superCategoryId?: string | null;
  categoryId?: string | null;
  seriesId?: string | null;
  productId?: string;
  superCategory?: { id: string; name: string } | null;
  category?: { id: string; name: string } | null;
  series?: { id: string; name: string } | null;
  product?: { id: string; name: string } | null;
}

export function listCatalogue(token: string, resource: string) {
  return request<CatalogueItem[]>(`/catalogue/${resource}`, {}, token);
}

export function createCatalogue(token: string, resource: string, payload: Record<string, unknown>) {
  return request<CatalogueItem>(
    `/catalogue/${resource}`,
    { method: 'POST', body: JSON.stringify(payload) },
    token,
  );
}

export function updateCatalogue(
  token: string,
  resource: string,
  id: string,
  payload: Record<string, unknown>,
) {
  return request<CatalogueItem>(
    `/catalogue/${resource}/${id}`,
    { method: 'PATCH', body: JSON.stringify(payload) },
    token,
  );
}

export function deleteCatalogue(token: string, resource: string, id: string) {
  return request<{ deleted: boolean }>(
    `/catalogue/${resource}/${id}`,
    { method: 'DELETE' },
    token,
  );
}

export interface OrderItemRecord {
  id: string;
  productId: string;
  variantId?: string | null;
  productName: string;
  variantName?: string | null;
  unitPricePaise: number;
  quantity: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  shippingAddress: string;
  paymentMethod: string;
  paymentStatus: string;
  utrNumber?: string | null;
  orderStatus: string;
  trackingNumber?: string | null;
  notes?: string | null;
  totalPaise: number;
  items: OrderItemRecord[];
  createdAt: string;
}

export function listOrders(token: string) {
  return request<OrderRecord[]>('/orders', {}, token);
}

export interface CustomerRecord {
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  shippingAddress: string;
  orderCount: number;
  totalSpentPaise: number;
  lastOrderAt: string;
}

export function listCustomers(token: string) {
  return request<CustomerRecord[]>('/customers', {}, token);
}

export interface InventoryItemRecord {
  id: string;
  type: 'product' | 'variant';
  name: string;
  productName: string;
  sku?: string | null;
  stock: number;
  isActive: boolean;
}

export function listInventory(token: string) {
  return request<InventoryItemRecord[]>('/inventory', {}, token);
}

export function adjustInventory(
  token: string,
  payload: { type: 'product' | 'variant'; id: string; stock: number },
) {
  return request('/inventory/adjust', { method: 'PATCH', body: JSON.stringify(payload) }, token);
}

export function updateOrder(
  token: string,
  id: string,
  payload: { orderStatus?: string; paymentStatus?: string; trackingNumber?: string | null; notes?: string | null },
) {
  return request<OrderRecord>(
    `/orders/${id}`,
    { method: 'PATCH', body: JSON.stringify(payload) },
    token,
  );
}

export interface ReturnRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  productName: string;
  reason: string;
  adminNotes?: string | null;
  status: string;
  createdAt: string;
}

export function listReturns(token: string) {
  return request<ReturnRecord[]>('/returns', {}, token);
}

export function updateReturnStatus(
  token: string,
  id: string,
  payload: { status?: string; adminNotes?: string | null; resellable?: boolean },
) {
  return request<ReturnRecord>(
    `/returns/${id}`,
    { method: 'PATCH', body: JSON.stringify(payload) },
    token,
  );
}

export interface CouponRecord {
  id: string;
  code: string;
  type: 'PERCENT' | 'FLAT';
  value: number;
  minOrderPaise: number;
  maxDiscountPaise: number | null;
  usageLimit: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export function listCoupons(token: string) {
  return request<CouponRecord[]>('/coupons', {}, token);
}

export function createCoupon(token: string, payload: Record<string, unknown>) {
  return request<CouponRecord>('/coupons', { method: 'POST', body: JSON.stringify(payload) }, token);
}

export function updateCoupon(token: string, id: string, payload: Record<string, unknown>) {
  return request<CouponRecord>(`/coupons/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, token);
}

export function deleteCoupon(token: string, id: string) {
  return request(`/coupons/${id}`, { method: 'DELETE' }, token);
}

export interface AnalyticsReport {
  totalRevenuePaise: number;
  totalOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  avgOrderValuePaise: number;
  statusBreakdown: Record<string, number>;
  topProducts: { productName: string; quantity: number; revenuePaise: number }[];
}

export function getAnalytics(token: string, range: string) {
  return request<AnalyticsReport>(`/analytics?range=${encodeURIComponent(range)}`, {}, token);
}

export interface ReviewRecord {
  id: string;
  productId: string;
  productName: string;
  customerName: string;
  customerPhone: string | null;
  rating: number;
  comment: string;
  adminReply: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

export function listReviews(token: string) {
  return request<ReviewRecord[]>('/reviews', {}, token);
}

export function updateReview(
  token: string,
  id: string,
  payload: { status?: string; adminReply?: string | null },
) {
  return request<ReviewRecord>(`/reviews/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, token);
}

export function deleteReview(token: string, id: string) {
  return request(`/reviews/${id}`, { method: 'DELETE' }, token);
}

export interface WishlistItemRecord {
  id: string;
  name: string;
  sku: string | null;
  stock: number;
  pricePaise: number;
  wishlistCount: number;
}

export function listTopWishlisted(token: string) {
  return request<WishlistItemRecord[]>('/wishlist/top', {}, token);
}

export interface CmsBannerRecord {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  linkUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface CmsPageRecord {
  id: string;
  slug: string;
  title: string;
  content: string;
  isActive: boolean;
}

export function listCmsBanners(token: string) {
  return request<CmsBannerRecord[]>('/cms/banners', {}, token);
}
export function createCmsBanner(token: string, payload: Record<string, unknown>) {
  return request<CmsBannerRecord>('/cms/banners', { method: 'POST', body: JSON.stringify(payload) }, token);
}
export function updateCmsBanner(token: string, id: string, payload: Record<string, unknown>) {
  return request<CmsBannerRecord>(`/cms/banners/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, token);
}
export function deleteCmsBanner(token: string, id: string) {
  return request(`/cms/banners/${id}`, { method: 'DELETE' }, token);
}

export function listCmsPages(token: string) {
  return request<CmsPageRecord[]>('/cms/pages', {}, token);
}
export function createCmsPage(token: string, payload: Record<string, unknown>) {
  return request<CmsPageRecord>('/cms/pages', { method: 'POST', body: JSON.stringify(payload) }, token);
}
export function updateCmsPage(token: string, id: string, payload: Record<string, unknown>) {
  return request<CmsPageRecord>(`/cms/pages/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, token);
}
export function deleteCmsPage(token: string, id: string) {
  return request(`/cms/pages/${id}`, { method: 'DELETE' }, token);
}

export interface SupportTicketRecord {
  id: string;
  customerName: string;
  customerContact: string;
  orderNumber: string | null;
  category: string;
  message: string;
  adminNotes: string | null;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  createdAt: string;
}

export function listSupportTickets(token: string) {
  return request<SupportTicketRecord[]>('/support', {}, token);
}
export function updateSupportTicket(token: string, id: string, payload: { status?: string; adminNotes?: string | null }) {
  return request<SupportTicketRecord>(`/support/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, token);
}

export interface NotificationLogRecord {
  id: string;
  channel: string;
  recipient: string;
  event: string;
  status: string;
  error: string | null;
  createdAt: string;
}

export function listNotificationLogs(token: string) {
  return request<NotificationLogRecord[]>('/notifications/logs', {}, token);
}
export function saveNotificationConfig(token: string, notificationConfig: string) {
  return request<ModuleSettings>('/notifications/config', { method: 'PATCH', body: JSON.stringify({ notificationConfig }) }, token);
}
export function sendTestNotification(token: string, channel: string, recipient: string) {
  return request<NotificationLogRecord>('/notifications/test', { method: 'POST', body: JSON.stringify({ channel, recipient }) }, token);
}

export interface BrandRecord {
  id: string;
  name: string;
  slug: string;
  logoKey: string | null;
  description: string | null;
  isActive: boolean;
}

export interface AttributeRecord {
  id: string;
  code: string;
  name: string;
  type: string;
  isFilterable: boolean;
  isRequired: boolean;
  options: { id: string; value: string }[];
}

export function listBrands(token: string) {
  return request<BrandRecord[]>('/catalogue/brands', {}, token);
}
export function createBrand(token: string, payload: { name: string; description?: string }) {
  return request<BrandRecord>('/catalogue/brands', { method: 'POST', body: JSON.stringify(payload) }, token);
}
export function deleteBrand(token: string, id: string) {
  return request(`/catalogue/brands/${id}`, { method: 'DELETE' }, token);
}

export function listAttributes(token: string) {
  return request<AttributeRecord[]>('/catalogue/attributes', {}, token);
}
export function createAttribute(token: string, payload: { name: string; type: string; options?: string[] }) {
  return request<AttributeRecord>('/catalogue/attributes', { method: 'POST', body: JSON.stringify(payload) }, token);
}
export function deleteAttribute(token: string, id: string) {
  return request(`/catalogue/attributes/${id}`, { method: 'DELETE' }, token);
}
