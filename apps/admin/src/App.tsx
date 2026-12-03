import { FormEvent, useEffect, useState } from 'react';
import { BarChart3, Bell, Boxes, CreditCard, FileText, FolderTree, Heart, LifeBuoy, LogOut, RotateCcw, ShieldCheck, ShoppingBag, Sliders, Star, Tag, Users } from 'lucide-react';
import {
  AuthUser,
  ModuleSettings,
  fetchMe,
  fetchSettings,
  login,
  setupAdmin,
  setupSuperAdmin,
  updateSettings,
} from './lib/api';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { CustomersDashboard } from './pages/admin/CustomersDashboard';
import { InventoryDashboard } from './pages/admin/InventoryDashboard';
import { AnalyticsDashboard } from './pages/admin/AnalyticsDashboard';
import { CmsDashboard } from './pages/admin/CmsDashboard';
import { CouponsDashboard } from './pages/admin/CouponsDashboard';
import { NotificationsDashboard } from './pages/admin/NotificationsDashboard';
import { OrdersDashboard } from './pages/admin/OrdersDashboard';
import { PaymentSettings } from './pages/admin/PaymentSettings';
import { ReturnsDashboard } from './pages/admin/ReturnsDashboard';
import { ReviewsDashboard } from './pages/admin/ReviewsDashboard';
import { SupportDashboard } from './pages/admin/SupportDashboard';
import { WishlistDashboard } from './pages/admin/WishlistDashboard';

export function App() {
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
  const isAdminPath = pathname.startsWith('/admin');
  const storageKey = isAdminPath ? 'pnp_admin_token' : 'pnp_super_admin_token';
  const [token, setToken] = useState<string | null>(() =>
    typeof window !== 'undefined' ? window.localStorage.getItem(storageKey) : null,
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [restoringSession, setRestoringSession] = useState<boolean>(() => Boolean(token));
  const [mode, setMode] = useState<'login' | 'setup-super' | 'setup-admin'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [settings, setSettings] = useState<ModuleSettings | null>(null);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [tplName, setTplName] = useState('');
  const [tplType, setTplType] = useState<'dropdown' | 'radio' | 'checkbox' | 'text'>('dropdown');
  const [tplValues, setTplValues] = useState('');
  const [adminSection, setAdminSection] = useState<'catalogue' | 'inventory' | 'orders' | 'returns' | 'customers' | 'coupons' | 'reviews' | 'analytics' | 'wishlist' | 'cms' | 'support' | 'notifications' | 'payments'>('catalogue');
  const [confirmDisable, setConfirmDisable] = useState<{
    key:
      | 'superCategoryEnabled'
      | 'categoryEnabled'
      | 'seriesEnabled'
      | 'variantEnabled'
      | 'onlinePaymentEnabled'
      | 'codEnabled'
      | 'manualUpiEnabled'
      | 'whatsappOrderEnabled'
      | 'returnEnabled'
      | 'couponsEnabled'
      | 'wishlistEnabled'
      | 'notificationsEnabled'
      | 'reviewsEnabled'
      | 'cmsEnabled'
      | 'supportEnabled';
    label: string;
  } | null>(null);

  useEffect(() => {
    if (!authError) return;
    const t = setTimeout(() => setAuthError(null), 3000);
    return () => clearTimeout(t);
  }, [authError]);

  useEffect(() => {
    if (!settingsError) return;
    const t = setTimeout(() => setSettingsError(null), 3000);
    return () => clearTimeout(t);
  }, [settingsError]);

  useEffect(() => {
    if (!token) {
      setRestoringSession(false);
      return;
    }
    if (!user) {
      fetchMe(token)
        .then((res) => setUser(res.user))
        .catch(() => {
          window.localStorage.removeItem(storageKey);
          setToken(null);
          setUser(null);
        })
        .finally(() => setRestoringSession(false));
      return;
    }
    setSettingsLoading(true);
    setSettingsError(null);
    fetchSettings(token)
      .then(setSettings)
      .catch((err: Error) => setSettingsError(err.message))
      .finally(() => setSettingsLoading(false));
  }, [token, user]);

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res =
        mode === 'setup-super'
          ? await setupSuperAdmin(email, password)
          : mode === 'setup-admin'
            ? await setupAdmin(email, password)
            : await login(email, password);
      window.localStorage.setItem(storageKey, res.token);
      setToken(res.token);
      setUser(res.user);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleToggle(
    key:
      | 'superCategoryEnabled'
      | 'categoryEnabled'
      | 'seriesEnabled'
      | 'variantEnabled'
      | 'paymentEnabled'
      | 'onlinePaymentEnabled'
      | 'codEnabled'
      | 'manualUpiEnabled'
      | 'whatsappOrderEnabled'
      | 'returnEnabled'
      | 'couponsEnabled'
      | 'wishlistEnabled'
      | 'notificationsEnabled'
      | 'reviewsEnabled'
      | 'cmsEnabled'
      | 'supportEnabled',
    nextValue: boolean,
  ) {
    if (!token || !settings) return;
    setSavingKey(key);
    setSettingsError(null);
    try {
      const updated = await updateSettings(token, { [key]: nextValue });
      setSettings(updated);
    } catch (err) {
      setSettingsError(err instanceof Error ? err.message : 'Failed to update setting');
    } finally {
      setSavingKey(null);
    }
  }

  if (restoringSession) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', fontSize: 14 }}>
        Restoring session...
      </div>
    );
  }

  if (!token || !user) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
        <div
          style={{
            width: '100%',
            maxWidth: 400,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: 24,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <ShieldCheck size={20} color="var(--accent)" />
            <h1 style={{ fontSize: 18, margin: 0 }}>
              {mode === 'setup-super'
                ? 'Initialize Super Admin'
                : mode === 'setup-admin'
                  ? 'Initialize Admin'
                  : isAdminPath
                    ? 'Admin Sign In'
                    : 'Super Admin Sign In'}
            </h1>
          </div>

          <form onSubmit={handleAuthSubmit} style={{ display: 'grid', gap: 12 }}>
            <label style={{ display: 'grid', gap: 4, fontSize: 13 }}>
              <span>Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="superadmin@example.com"
                style={{
                  padding: '8px 10px',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                }}
              />
            </label>

            <label style={{ display: 'grid', gap: 4, fontSize: 13 }}>
              <span>Password</span>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                style={{
                  padding: '8px 10px',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                }}
              />
            </label>

            {authError && (
              <div style={{ color: 'var(--danger)', fontSize: 13 }}>{authError}</div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              style={{
                padding: '10px 14px',
                background: 'var(--accent)',
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                fontWeight: 600,
              }}
            >
              {authLoading
                ? 'Please wait...'
                : mode === 'setup-super'
                  ? 'Create Super Admin'
                  : mode === 'setup-admin'
                    ? 'Create Admin'
                    : 'Sign In'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setMode(
                mode === 'login' ? (isAdminPath ? 'setup-admin' : 'setup-super') : 'login',
              );
              setAuthError(null);
            }}
            style={{
              marginTop: 14,
              background: 'none',
              border: 'none',
              padding: 0,
              color: 'var(--accent)',
              fontSize: 13,
            }}
          >
            {mode === 'login'
              ? isAdminPath
                ? 'First time running locally? Initialize Admin'
                : 'First time running locally? Initialize Super Admin'
              : 'Already initialized? Sign in'}
          </button>
        </div>
      </div>
    );
  }

  const isSuperAdmin = user.role === 'SUPER_ADMIN';

  return (
    <div style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: '240px 1fr', background: '#f8fafc' }}>
      <aside
        style={{
          background: 'var(--surface)',
          borderRight: '1px solid var(--border)',
          padding: '18px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 8px', fontWeight: 700, fontSize: 16 }}>
          <Sliders size={20} color="var(--accent)" />
          <span>P&amp;P Store</span>
        </div>

        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', padding: '0 10px', textTransform: 'uppercase' }}>
          {isSuperAdmin ? 'Configuration' : 'Catalogue'}
        </div>

        {!isSuperAdmin && (
          <div style={{ display: 'grid', gap: 4 }}>
            <button
              type="button"
              onClick={() => setAdminSection('catalogue')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '9px 12px',
                borderRadius: 8,
                border: 'none',
                background: adminSection === 'catalogue' ? '#eff6ff' : 'transparent',
                color: adminSection === 'catalogue' ? 'var(--accent)' : 'var(--ink)',
                fontWeight: adminSection === 'catalogue' ? 600 : 500,
                fontSize: 14,
                textAlign: 'left',
              }}
            >
              <FolderTree size={16} />
              <span>Catalogue</span>
            </button>

            <button
              type="button"
              onClick={() => setAdminSection('inventory')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '9px 12px',
                borderRadius: 8,
                border: 'none',
                background: adminSection === 'inventory' ? '#eff6ff' : 'transparent',
                color: adminSection === 'inventory' ? 'var(--accent)' : 'var(--ink)',
                fontWeight: adminSection === 'inventory' ? 600 : 500,
                fontSize: 14,
                textAlign: 'left',
              }}
            >
              <Boxes size={16} />
              <span>Inventory</span>
            </button>

            <button
              type="button"
              onClick={() => setAdminSection('orders')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '9px 12px',
                borderRadius: 8,
                border: 'none',
                background: adminSection === 'orders' ? '#eff6ff' : 'transparent',
                color: adminSection === 'orders' ? 'var(--accent)' : 'var(--ink)',
                fontWeight: adminSection === 'orders' ? 600 : 500,
                fontSize: 14,
                textAlign: 'left',
              }}
            >
              <ShoppingBag size={16} />
              <span>Orders</span>
            </button>

            <button
              type="button"
              onClick={() => setAdminSection('customers')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '9px 12px',
                borderRadius: 8,
                border: 'none',
                background: adminSection === 'customers' ? '#eff6ff' : 'transparent',
                color: adminSection === 'customers' ? 'var(--accent)' : 'var(--ink)',
                fontWeight: adminSection === 'customers' ? 600 : 500,
                fontSize: 14,
                textAlign: 'left',
              }}
            >
              <Users size={16} />
              <span>Customers</span>
            </button>

            {settings?.returnEnabled && (
              <button
                type="button"
                onClick={() => setAdminSection('returns')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: 'none',
                  background: adminSection === 'returns' ? '#eff6ff' : 'transparent',
                  color: adminSection === 'returns' ? 'var(--accent)' : 'var(--ink)',
                  fontWeight: adminSection === 'returns' ? 600 : 500,
                  fontSize: 14,
                  textAlign: 'left',
                }}
              >
                <RotateCcw size={16} />
                <span>Returns</span>
              </button>
            )}

            {settings?.couponsEnabled && (
              <button
                type="button"
                onClick={() => setAdminSection('coupons')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: 'none',
                  background: adminSection === 'coupons' ? '#eff6ff' : 'transparent',
                  color: adminSection === 'coupons' ? 'var(--accent)' : 'var(--ink)',
                  fontWeight: adminSection === 'coupons' ? 600 : 500,
                  fontSize: 14,
                  textAlign: 'left',
                }}
              >
                <Tag size={16} />
                <span>Coupons</span>
              </button>
            )}

            {settings?.reviewsEnabled !== false && (
              <button
                type="button"
                onClick={() => setAdminSection('reviews')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: 'none',
                  background: adminSection === 'reviews' ? '#eff6ff' : 'transparent',
                  color: adminSection === 'reviews' ? 'var(--accent)' : 'var(--ink)',
                  fontWeight: adminSection === 'reviews' ? 600 : 500,
                  fontSize: 14,
                  textAlign: 'left',
                }}
              >
                <Star size={16} />
                <span>Reviews</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setAdminSection('analytics')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '9px 12px',
                borderRadius: 8,
                border: 'none',
                background: adminSection === 'analytics' ? '#eff6ff' : 'transparent',
                color: adminSection === 'analytics' ? 'var(--accent)' : 'var(--ink)',
                fontWeight: adminSection === 'analytics' ? 600 : 500,
                fontSize: 14,
                textAlign: 'left',
              }}
            >
              <BarChart3 size={16} />
              <span>Analytics</span>
            </button>

            {settings?.wishlistEnabled && (
              <button
                type="button"
                onClick={() => setAdminSection('wishlist')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: 'none',
                  background: adminSection === 'wishlist' ? '#eff6ff' : 'transparent',
                  color: adminSection === 'wishlist' ? 'var(--accent)' : 'var(--ink)',
                  fontWeight: adminSection === 'wishlist' ? 600 : 500,
                  fontSize: 14,
                  textAlign: 'left',
                }}
              >
                <Heart size={16} />
                <span>Wishlist</span>
              </button>
            )}

            {settings?.cmsEnabled !== false && (
              <button
                type="button"
                onClick={() => setAdminSection('cms')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: 'none',
                  background: adminSection === 'cms' ? '#eff6ff' : 'transparent',
                  color: adminSection === 'cms' ? 'var(--accent)' : 'var(--ink)',
                  fontWeight: adminSection === 'cms' ? 600 : 500,
                  fontSize: 14,
                  textAlign: 'left',
                }}
              >
                <FileText size={16} />
                <span>CMS</span>
              </button>
            )}

            {settings?.supportEnabled !== false && (
              <button
                type="button"
                onClick={() => setAdminSection('support')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: 'none',
                  background: adminSection === 'support' ? '#eff6ff' : 'transparent',
                  color: adminSection === 'support' ? 'var(--accent)' : 'var(--ink)',
                  fontWeight: adminSection === 'support' ? 600 : 500,
                  fontSize: 14,
                  textAlign: 'left',
                }}
              >
                <LifeBuoy size={16} />
                <span>Support</span>
              </button>
            )}

            {settings?.notificationsEnabled && (
              <button
                type="button"
                onClick={() => setAdminSection('notifications')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: 'none',
                  background: adminSection === 'notifications' ? '#eff6ff' : 'transparent',
                  color: adminSection === 'notifications' ? 'var(--accent)' : 'var(--ink)',
                  fontWeight: adminSection === 'notifications' ? 600 : 500,
                  fontSize: 14,
                  textAlign: 'left',
                }}
              >
                <Bell size={16} />
                <span>Notifications</span>
              </button>
            )}

            {settings &&
              (settings.onlinePaymentEnabled ||
                settings.codEnabled ||
                settings.manualUpiEnabled ||
                settings.whatsappOrderEnabled) && (
                <button
                  type="button"
                  onClick={() => setAdminSection('payments')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '9px 12px',
                    borderRadius: 8,
                    border: 'none',
                    background: adminSection === 'payments' ? '#eff6ff' : 'transparent',
                    color: adminSection === 'payments' ? 'var(--accent)' : 'var(--ink)',
                    fontWeight: adminSection === 'payments' ? 600 : 500,
                    fontSize: 14,
                    textAlign: 'left',
                  }}
                >
                  <CreditCard size={16} />
                  <span>Payment Settings</span>
                </button>
              )}
          </div>
        )}

        {isSuperAdmin && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '9px 12px',
              borderRadius: 8,
              background: '#eff6ff',
              color: 'var(--accent)',
              fontWeight: 600,
              fontSize: 14,
            }}
          >
            <Sliders size={16} />
            <span>Optional Modules</span>
          </div>
        )}

        <div style={{ marginTop: 'auto', fontSize: 12, color: 'var(--muted)', padding: '8px 10px' }}>
          Role: <strong>{user.role}</strong>
        </div>
      </aside>

      <div style={{ display: 'grid', gridTemplateRows: '64px 1fr', minWidth: 0 }}>
        <header
          style={{
            background: 'var(--surface)',
            borderBottom: '1px solid var(--border)',
            padding: '0 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 18 }}>
            {isSuperAdmin
              ? 'Optional Modules'
              : ({
                  catalogue: 'Catalogue Management',
                  inventory: 'Inventory Management',
                  orders: 'Orders Management',
                  returns: 'Returns Management',
                  customers: 'Customers',
                  coupons: 'Coupons & Discounts',
                  reviews: 'Reviews & Ratings',
                  analytics: 'Analytics & Reports',
                  wishlist: 'Wishlist',
                  cms: 'CMS Management',
                  support: 'Customer Support',
                  notifications: 'Notifications',
                  payments: 'Payment Settings',
                }[adminSection] ?? 'Catalogue Management')}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 13 }}>
            <span style={{ color: 'var(--muted)' }}>{user.email}</span>
            <button
              type="button"
              onClick={() => {
                window.localStorage.removeItem(storageKey);
                setToken(null);
                setUser(null);
                setSettings(null);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 6,
              }}
            >
              <LogOut size={14} />
              <span>Sign out</span>
            </button>
          </div>
        </header>

        <main style={{ padding: 28, minWidth: 0 }}>
          {settingsLoading && <p style={{ fontSize: 14 }}>Loading settings...</p>}
          {settingsError && <p style={{ color: 'var(--danger)', fontSize: 14 }}>{settingsError}</p>}

          {settings && !isSuperAdmin && adminSection === 'catalogue' && (
            <AdminDashboard token={token} settings={settings} />
          )}

          {settings && !isSuperAdmin && adminSection === 'inventory' && (
            <InventoryDashboard token={token} />
          )}

          {settings && !isSuperAdmin && adminSection === 'orders' && (
            <OrdersDashboard token={token} />
          )}

          {settings && !isSuperAdmin && adminSection === 'returns' && (
            <ReturnsDashboard token={token} />
          )}

          {settings && !isSuperAdmin && adminSection === 'coupons' && (
            <CouponsDashboard token={token} />
          )}

          {settings && !isSuperAdmin && adminSection === 'reviews' && (
            <ReviewsDashboard token={token} />
          )}

          {settings && !isSuperAdmin && adminSection === 'analytics' && (
            <AnalyticsDashboard token={token} />
          )}

          {settings && !isSuperAdmin && adminSection === 'wishlist' && (
            <WishlistDashboard token={token} />
          )}

          {settings && !isSuperAdmin && adminSection === 'cms' && (
            <CmsDashboard token={token} />
          )}

          {settings && !isSuperAdmin && adminSection === 'support' && (
            <SupportDashboard token={token} />
          )}

          {settings && !isSuperAdmin && adminSection === 'notifications' && (
            <NotificationsDashboard token={token} settings={settings} onUpdated={setSettings} />
          )}

          {settings && !isSuperAdmin && adminSection === 'customers' && (
            <CustomersDashboard token={token} />
          )}

          {settings && !isSuperAdmin && adminSection === 'payments' && (
            <PaymentSettings token={token} settings={settings} onUpdated={setSettings} />
          )}

          {settings && isSuperAdmin && (
            <div style={{ display: 'grid', gap: 16, maxWidth: 880 }}>
              <div
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  padding: 20,
                  display: 'grid',
                  gap: 14,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <FolderTree size={20} color="var(--accent)" style={{ marginTop: 2 }} />
                  <div>
                    <div style={{ fontWeight: 600 }}>Catalogue Management</div>
                    <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                      Enable or disable individual catalogue structures for this client.
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gap: 10, paddingLeft: 32 }}>
                  {(
                    [
                      { key: 'superCategoryEnabled', label: 'Super Category' },
                      { key: 'categoryEnabled', label: 'Category' },
                      { key: 'seriesEnabled', label: 'Series' },
                      { key: 'variantEnabled', label: 'Variant' },
                    ] as const
                  ).map((item) => {
                    const enabled = settings[item.key];
                    return (
                      <div
                        key={item.key}
                        style={{
                          padding: '10px 14px',
                          border: '1px solid var(--border)',
                          borderRadius: 6,
                          display: 'grid',
                          gap: 10,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: 14, fontWeight: 500 }}>{item.label}</span>
                          <button
                            type="button"
                            disabled={!isSuperAdmin || savingKey === item.key}
                            onClick={() => {
                              if (enabled) {
                                setConfirmDisable({ key: item.key, label: item.label });
                              } else {
                                handleToggle(item.key, true);
                              }
                            }}
                            style={{
                              padding: '6px 14px',
                              borderRadius: 6,
                              border: '1px solid var(--border)',
                              background: enabled ? 'var(--accent)' : '#f3f4f6',
                              color: enabled ? '#fff' : 'var(--ink)',
                              fontWeight: 600,
                              minWidth: 96,
                              fontSize: 13,
                            }}
                          >
                            {savingKey === item.key ? 'Saving...' : enabled ? 'Enabled' : 'Disabled'}
                          </button>
                        </div>

                        {item.key === 'variantEnabled' && enabled && (
                          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, display: 'grid', gap: 10 }}>
                            <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                              Pre-define option names &amp; values for Admin (e.g. Color: Red, Blue, Black).
                            </div>
                            <form
                              onSubmit={async (e) => {
                                e.preventDefault();
                                if (!token || !tplName.trim()) return;
                                if (tplType !== 'text' && !tplValues.trim()) return;
                                const existing: { name: string; type?: string; values: string[] }[] = settings.variantTemplates
                                  ? JSON.parse(settings.variantTemplates)
                                  : [];
                                const values = tplType === 'text' ? [] : tplValues.split(',').map((v) => v.trim()).filter(Boolean);
                                const next = [
                                  ...existing.filter((t) => t.name.toLowerCase() !== tplName.trim().toLowerCase()),
                                  { name: tplName.trim(), type: tplType, values },
                                ];
                                setSavingKey('variantTemplates');
                                try {
                                  const updated = await updateSettings(token, { variantTemplates: JSON.stringify(next) });
                                  setSettings(updated);
                                  setTplName('');
                                  setTplValues('');
                                } catch (err) {
                                  setSettingsError(err instanceof Error ? err.message : 'Failed to save template');
                                } finally {
                                  setSavingKey(null);
                                }
                              }}
                              style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
                            >
                              <input
                                type="text"
                                required
                                value={tplName}
                                onChange={(e) => setTplName(e.target.value)}
                                placeholder="Option Name (e.g. Color, Size)"
                                style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6, fontSize: 13 }}
                              />
                              <select
                                value={tplType}
                                onChange={(e) => setTplType(e.target.value as 'dropdown' | 'radio' | 'checkbox' | 'text')}
                                style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6, fontSize: 13 }}
                              >
                                <option value="dropdown">Dropdown</option>
                                <option value="radio">Radio</option>
                                <option value="checkbox">Checkbox</option>
                                <option value="text">Text</option>
                              </select>
                              {tplType !== 'text' && (
                                <input
                                  type="text"
                                  required
                                  value={tplValues}
                                  onChange={(e) => setTplValues(e.target.value)}
                                  placeholder="Values (comma separated, e.g. Red, Blue)"
                                  style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6, fontSize: 13, flex: 1, minWidth: 180 }}
                                />
                              )}
                              <button
                                type="submit"
                                disabled={savingKey === 'variantTemplates'}
                                style={{
                                  padding: '7px 14px',
                                  background: 'var(--accent)',
                                  color: '#fff',
                                  border: 'none',
                                  borderRadius: 6,
                                  fontWeight: 600,
                                  fontSize: 13,
                                }}
                              >
                                Add
                              </button>
                            </form>

                            {(() => {
                              let templates: { name: string; type?: string; values: string[] }[] = [];
                              if (settings.variantTemplates) {
                                try {
                                  templates = JSON.parse(settings.variantTemplates);
                                } catch { /* ignore */ }
                              }
                              if (templates.length === 0) return null;
                              return (
                                <div style={{ display: 'grid', gap: 6 }}>
                                  {templates.map((t) => (
                                    <div
                                      key={t.name}
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        padding: '6px 10px',
                                        background: '#f8fafc',
                                        borderRadius: 6,
                                        fontSize: 13,
                                      }}
                                    >
                                      <div>
                                        <strong>{t.name}</strong>{' '}
                                        <span style={{ fontSize: 11, color: 'var(--accent)', background: '#eff6ff', padding: '1px 6px', borderRadius: 4 }}>
                                          {t.type || 'dropdown'}
                                        </span>
                                        {t.values.length > 0 && (
                                          <span style={{ color: 'var(--muted)', marginLeft: 6 }}>{t.values.join(', ')}</span>
                                        )}
                                      </div>
                                      <div style={{ display: 'flex', gap: 10 }}>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setTplName(t.name);
                                            setTplType((t.type as 'dropdown' | 'checkbox' | 'radio' | 'text') || 'dropdown');
                                            setTplValues((t.values || []).join(', '));
                                          }}
                                          style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: 12, fontWeight: 600 }}
                                        >
                                          Edit
                                        </button>
                                        <button
                                          type="button"
                                          onClick={async () => {
                                          if (!token) return;
                                          const next = templates.filter((item) => item.name !== t.name);
                                          const updated = await updateSettings(token, { variantTemplates: JSON.stringify(next) });
                                          setSettings(updated);
                                        }}
                                        style={{ background: 'none', border: 'none', color: 'var(--danger)', fontSize: 12 }}
                                      >
                                        Remove
                                      </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              );
                            })()}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  padding: 20,
                  display: 'grid',
                  gap: 14,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <CreditCard size={20} color="var(--accent)" style={{ marginTop: 2 }} />
                  <div>
                    <div style={{ fontWeight: 600 }}>Payment Management</div>
                    <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                      Controls payment and checkout modes for this client deployment.
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gap: 8, paddingLeft: 32 }}>
                    {(
                      [
                        { key: 'onlinePaymentEnabled', label: 'Online Payment Gateway (Razorpay / Cashfree / PhonePe / Stripe)' },
                        { key: 'codEnabled', label: 'Cash on Delivery (COD)' },
                        { key: 'manualUpiEnabled', label: 'Manual UPI / QR / Bank Transfer' },
                        { key: 'whatsappOrderEnabled', label: 'WhatsApp Order / Checkout' },
                      ] as const
                    ).map((mode) => {
                      const enabled = settings[mode.key];
                      return (
                        <div
                          key={mode.key}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '10px 14px',
                            border: '1px solid var(--border)',
                            borderRadius: 6,
                          }}
                        >
                          <span style={{ fontSize: 13, fontWeight: 500 }}>{mode.label}</span>
                          <button
                            type="button"
                            disabled={!isSuperAdmin || savingKey === mode.key}
                            onClick={() => {
                              if (enabled) {
                                setConfirmDisable({ key: mode.key, label: mode.label });
                              } else {
                                handleToggle(mode.key, true);
                              }
                            }}
                            style={{
                              padding: '6px 14px',
                              borderRadius: 6,
                              border: '1px solid var(--border)',
                              background: enabled ? 'var(--accent)' : '#f3f4f6',
                              color: enabled ? '#fff' : 'var(--ink)',
                              fontWeight: 600,
                              minWidth: 96,
                              fontSize: 13,
                            }}
                          >
                            {savingKey === mode.key ? 'Saving...' : enabled ? 'Enabled' : 'Disabled'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
              </div>

              <div
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 20,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>Return Management</div>
                  <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 2 }}>
                    Allow customers to request returns and let Admin manage return statuses &amp; stock restoration.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={savingKey === 'returnEnabled'}
                  onClick={() => {
                    if (settings.returnEnabled) {
                      setConfirmDisable({ key: 'returnEnabled', label: 'Return Management' });
                    } else {
                      handleToggle('returnEnabled', true);
                    }
                  }}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: settings.returnEnabled ? 'var(--accent)' : '#f3f4f6',
                    color: settings.returnEnabled ? '#fff' : 'var(--ink)',
                    fontWeight: 600,
                    minWidth: 96,
                    fontSize: 13,
                  }}
                >
                  {savingKey === 'returnEnabled' ? 'Saving...' : settings.returnEnabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              <div
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 20,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>Coupons &amp; Discounts</div>
                  <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 2 }}>
                    Allow Admin to create promo codes and let customers apply coupons at checkout.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={savingKey === 'couponsEnabled'}
                  onClick={() => {
                    if (settings.couponsEnabled) {
                      setConfirmDisable({ key: 'couponsEnabled', label: 'Coupons & Discounts' });
                    } else {
                      handleToggle('couponsEnabled', true);
                    }
                  }}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: settings.couponsEnabled ? 'var(--accent)' : '#f3f4f6',
                    color: settings.couponsEnabled ? '#fff' : 'var(--ink)',
                    fontWeight: 600,
                    minWidth: 96,
                    fontSize: 13,
                  }}
                >
                  {savingKey === 'couponsEnabled' ? 'Saving...' : settings.couponsEnabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              <div
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 20,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>Wishlist</div>
                  <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 2 }}>
                    Let customers save favourite products and let Admin see most-wishlisted demand.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={savingKey === 'wishlistEnabled'}
                  onClick={() => {
                    if (settings.wishlistEnabled) {
                      setConfirmDisable({ key: 'wishlistEnabled', label: 'Wishlist' });
                    } else {
                      handleToggle('wishlistEnabled', true);
                    }
                  }}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: settings.wishlistEnabled ? 'var(--accent)' : '#f3f4f6',
                    color: settings.wishlistEnabled ? '#fff' : 'var(--ink)',
                    fontWeight: 600,
                    minWidth: 96,
                    fontSize: 13,
                  }}
                >
                  {savingKey === 'wishlistEnabled' ? 'Saving...' : settings.wishlistEnabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              <div
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 20,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>Notifications (Email / SMS / WhatsApp)</div>
                  <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 2 }}>
                    Allow Admin to configure notification channels and view delivery logs.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={savingKey === 'notificationsEnabled'}
                  onClick={() => {
                    if (settings.notificationsEnabled) {
                      setConfirmDisable({ key: 'notificationsEnabled', label: 'Notifications' });
                    } else {
                      handleToggle('notificationsEnabled', true);
                    }
                  }}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: settings.notificationsEnabled ? 'var(--accent)' : '#f3f4f6',
                    color: settings.notificationsEnabled ? '#fff' : 'var(--ink)',
                    fontWeight: 600,
                    minWidth: 96,
                    fontSize: 13,
                  }}
                >
                  {savingKey === 'notificationsEnabled' ? 'Saving...' : settings.notificationsEnabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              <div
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 20,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>Reviews &amp; Ratings</div>
                  <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 2 }}>
                    Allow customers to submit product reviews and let Admin moderate them.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={savingKey === 'reviewsEnabled'}
                  onClick={() => {
                    if (settings.reviewsEnabled !== false) {
                      setConfirmDisable({ key: 'reviewsEnabled', label: 'Reviews & Ratings' });
                    } else {
                      handleToggle('reviewsEnabled', true);
                    }
                  }}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: settings.reviewsEnabled !== false ? 'var(--accent)' : '#f3f4f6',
                    color: settings.reviewsEnabled !== false ? '#fff' : 'var(--ink)',
                    fontWeight: 600,
                    minWidth: 96,
                    fontSize: 13,
                  }}
                >
                  {savingKey === 'reviewsEnabled' ? 'Saving...' : settings.reviewsEnabled !== false ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              <div
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 20,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>CMS Management</div>
                  <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 2 }}>
                    Allow Admin to manage homepage banners and dynamic store pages.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={savingKey === 'cmsEnabled'}
                  onClick={() => {
                    if (settings.cmsEnabled !== false) {
                      setConfirmDisable({ key: 'cmsEnabled', label: 'CMS Management' });
                    } else {
                      handleToggle('cmsEnabled', true);
                    }
                  }}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: settings.cmsEnabled !== false ? 'var(--accent)' : '#f3f4f6',
                    color: settings.cmsEnabled !== false ? '#fff' : 'var(--ink)',
                    fontWeight: 600,
                    minWidth: 96,
                    fontSize: 13,
                  }}
                >
                  {savingKey === 'cmsEnabled' ? 'Saving...' : settings.cmsEnabled !== false ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              <div
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 20,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>Customer Support</div>
                  <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 2 }}>
                    Allow customers to submit support tickets and let Admin manage them.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={savingKey === 'supportEnabled'}
                  onClick={() => {
                    if (settings.supportEnabled !== false) {
                      setConfirmDisable({ key: 'supportEnabled', label: 'Customer Support' });
                    } else {
                      handleToggle('supportEnabled', true);
                    }
                  }}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: settings.supportEnabled !== false ? 'var(--accent)' : '#f3f4f6',
                    color: settings.supportEnabled !== false ? '#fff' : 'var(--ink)',
                    fontWeight: 600,
                    minWidth: 96,
                    fontSize: 13,
                  }}
                >
                  {savingKey === 'supportEnabled' ? 'Saving...' : settings.supportEnabled !== false ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              <div
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 20,
                  display: 'grid',
                  gap: 12,
                }}
              >
                <div style={{ fontWeight: 600, fontSize: 15 }}>Store &amp; Business Rules</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
                  <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 600 }}>
                    Default Currency
                    <select
                      value={settings.defaultCurrencyCode || 'INR'}
                      onChange={async (e) => {
                        const updated = await updateSettings(token, { defaultCurrencyCode: e.target.value } as Partial<ModuleSettings>);
                        setSettings(updated);
                      }}
                      style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
                    >
                      <option value="INR">INR (₹, 2 decimals)</option>
                      <option value="USD">USD ($, 2 decimals)</option>
                      <option value="JPY">JPY (¥, 0 decimals)</option>
                      <option value="KWD">KWD (3 decimals)</option>
                    </select>
                  </label>
                  <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 600 }}>
                    Low Stock Threshold
                    <input
                      type="number"
                      min="0"
                      defaultValue={settings.lowStockThreshold ?? 5}
                      onBlur={async (e) => {
                        const updated = await updateSettings(token, { lowStockThreshold: Number(e.target.value || 5) } as Partial<ModuleSettings>);
                        setSettings(updated);
                      }}
                      style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
                    />
                  </label>
                  <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 600 }}>
                    Default Return Window (Days)
                    <input
                      type="number"
                      min="1"
                      defaultValue={settings.defaultReturnWindowDays ?? 7}
                      onBlur={async (e) => {
                        const updated = await updateSettings(token, { defaultReturnWindowDays: Number(e.target.value || 7) } as Partial<ModuleSettings>);
                        setSettings(updated);
                      }}
                      style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
                    />
                  </label>
                  <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 600 }}>
                    GST / Tax Number
                    <input
                      type="text"
                      defaultValue={settings.gstNumber || ''}
                      placeholder="Optional GSTIN"
                      onBlur={async (e) => {
                        const updated = await updateSettings(token, { gstNumber: e.target.value || null } as Partial<ModuleSettings>);
                        setSettings(updated);
                      }}
                      style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
                    />
                  </label>
                </div>
                <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 13 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={Boolean(settings.taxEnabled)}
                      onChange={async (e) => {
                        const updated = await updateSettings(token, { taxEnabled: e.target.checked } as Partial<ModuleSettings>);
                        setSettings(updated);
                      }}
                    />
                    Tax / GST Enabled
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={Boolean(settings.allowBackorders)}
                      onChange={async (e) => {
                        const updated = await updateSettings(token, { allowBackorders: e.target.checked } as Partial<ModuleSettings>);
                        setSettings(updated);
                      }}
                    />
                    Allow Backorders (order when stock = 0)
                  </label>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {confirmDisable && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(17, 24, 39, 0.4)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            zIndex: 50,
          }}
        >
          <div
            style={{
              background: 'var(--surface)',
              borderRadius: 'var(--radius)',
              width: '100%',
              maxWidth: 420,
              padding: 22,
              display: 'grid',
              gap: 12,
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
            }}
          >
            <h4 style={{ margin: 0, fontSize: 16 }}>Confirm Disable</h4>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>
              Are you sure you want to disable <strong>{confirmDisable.label}</strong>? Admin and customers will lose access to this option.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
              <button
                type="button"
                onClick={() => setConfirmDisable(null)}
                style={{
                  padding: '8px 14px',
                  background: '#f8fafc',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = confirmDisable;
                  setConfirmDisable(null);
                  await handleToggle(target.key, false);
                }}
                style={{
                  padding: '8px 16px',
                  background: 'var(--danger)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  fontWeight: 600,
                }}
              >
                Disable
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
