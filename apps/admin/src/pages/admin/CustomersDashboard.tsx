import { useEffect, useState } from 'react';
import { Eye, MessageCircle, Search, X } from 'lucide-react';
import { CustomerRecord, OrderRecord, listCustomers, listOrders } from '../../lib/api';
import { formatMoney } from '../../lib/currency';

export function CustomersDashboard({ token }: { token: string }) {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 25;

  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);
  const [customerOrders, setCustomerOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setCustomers(await listCustomers(token));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [token]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 3000);
    return () => clearTimeout(t);
  }, [error]);

  async function openCustomerOrders(customer: CustomerRecord) {
    setSelectedCustomer(customer);
    setOrdersLoading(true);
    try {
      const all = await listOrders(token);
      setCustomerOrders(
        all.filter((o) => o.customerPhone.trim() === customer.customerPhone.trim()),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load customer orders');
    } finally {
      setOrdersLoading(false);
    }
  }

  const filtered = customers.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.customerName.toLowerCase().includes(q) ||
      c.customerPhone.toLowerCase().includes(q) ||
      (c.customerEmail || '').toLowerCase().includes(q)
    );
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
        {[
          { label: 'Total Customers', value: customers.length, color: 'var(--ink)' },
          { label: 'Repeat Buyers', value: customers.filter((c) => c.orderCount > 1).length, color: '#2563eb' },
          { label: 'Total Orders', value: customers.reduce((s, c) => s + c.orderCount, 0), color: '#d97706' },
          {
            label: 'Total Revenue',
            value: formatMoney(customers.reduce((s, c) => s + c.totalSpentPaise, 0)),
            color: '#16a34a',
          },
        ].map((card) => (
          <div
            key={card.label}
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              padding: '12px 16px',
            }}
          >
            <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 500 }}>{card.label}</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: card.color, marginTop: 4 }}>{card.value}</div>
          </div>
        ))}
      </div>
      <div
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          overflow: 'hidden',
        }}
      >
      <div
        style={{
          padding: '14px 18px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--muted)' }} />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search Name, Phone, Email..."
            style={{
              padding: '7px 10px 7px 30px',
              border: '1px solid var(--border)',
              borderRadius: 6,
              fontSize: 13,
              minWidth: 230,
              background: '#f8fafc',
            }}
          />
        </div>

        <button
          type="button"
          onClick={load}
          style={{
            padding: '6px 12px',
            border: '1px solid var(--border)',
            borderRadius: 6,
            background: '#f8fafc',
            fontSize: 13,
          }}
        >
          Refresh
        </button>
      </div>

      {error && <div style={{ color: 'var(--danger)', fontSize: 13, padding: '10px 18px' }}>{error}</div>}
      {loading && <div style={{ fontSize: 14, padding: '10px 18px' }}>Loading customers...</div>}

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead>
            <tr
              style={{
                background: '#f8fafc',
                borderBottom: '1px solid var(--border)',
                textAlign: 'left',
                color: 'var(--muted)',
                fontSize: 11,
                textTransform: 'uppercase',
              }}
            >
              <th style={{ padding: '12px 18px' }}>Customer</th>
              <th style={{ padding: '12px 18px' }}>Contact</th>
              <th style={{ padding: '12px 18px' }}>Address</th>
              <th style={{ padding: '12px 18px' }}>Orders</th>
              <th style={{ padding: '12px 18px' }}>Total Spent</th>
              <th style={{ padding: '12px 18px' }}>Last Order</th>
              <th style={{ padding: '12px 18px', textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: 24, color: 'var(--muted)', textAlign: 'center' }}>
                  No customers found.
                </td>
              </tr>
            ) : (
              paged.map((c) => {
                const cleanPhone = c.customerPhone.replace(/[^0-9]/g, '');
                return (
                  <tr key={c.customerPhone} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '12px 18px', fontWeight: 500 }}>{c.customerName}</td>
                    <td style={{ padding: '12px 18px', fontSize: 13 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>{c.customerPhone}</span>
                        {cleanPhone && (
                          <a
                            href={`https://wa.me/${cleanPhone}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Message on WhatsApp"
                            style={{ color: '#16a34a', display: 'inline-flex' }}
                          >
                            <MessageCircle size={14} />
                          </a>
                        )}
                      </div>
                      {c.customerEmail && <div style={{ color: 'var(--muted)' }}>{c.customerEmail}</div>}
                    </td>
                    <td style={{ padding: '12px 18px', fontSize: 13, color: 'var(--muted)' }}>{c.shippingAddress}</td>
                    <td style={{ padding: '12px 18px', fontWeight: 600 }}>{c.orderCount}</td>
                    <td style={{ padding: '12px 18px', fontWeight: 600 }}>
                      {formatMoney(c.totalSpentPaise)}
                    </td>
                    <td style={{ padding: '12px 18px', fontSize: 13, color: 'var(--muted)' }}>
                      {new Date(c.lastOrderAt).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => openCustomerOrders(c)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '5px 10px',
                          border: '1px solid var(--border)',
                          borderRadius: 6,
                          background: '#f8fafc',
                          fontSize: 12,
                          fontWeight: 500,
                        }}
                      >
                        <Eye size={14} />
                        <span>View Orders</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div
          style={{
            padding: '12px 18px',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 13,
            color: 'var(--muted)',
          }}
        >
          <span>
            Page {currentPage} of {totalPages} ({filtered.length} customers)
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              style={{ padding: '5px 10px', border: '1px solid var(--border)', borderRadius: 6, background: '#f8fafc' }}
            >
              Previous
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              style={{ padding: '5px 10px', border: '1px solid var(--border)', borderRadius: 6, background: '#f8fafc' }}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {selectedCustomer && (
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
              maxWidth: 560,
              maxHeight: '85vh',
              overflowY: 'auto',
              padding: 22,
              display: 'grid',
              gap: 12,
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h4 style={{ margin: 0, fontSize: 16 }}>Orders for {selectedCustomer.customerName}</h4>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                style={{ background: 'none', border: 'none', padding: 4 }}
              >
                <X size={18} />
              </button>
            </div>

            {ordersLoading ? (
              <p style={{ fontSize: 14, margin: 0 }}>Loading orders...</p>
            ) : customerOrders.length === 0 ? (
              <p style={{ fontSize: 14, color: 'var(--muted)', margin: 0 }}>No orders found.</p>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {customerOrders.map((o) => (
                  <div
                    key={o.id}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                      padding: 12,
                      fontSize: 13,
                      display: 'grid',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                      <span>{o.orderNumber}</span>
                      <span>{formatMoney(o.totalPaise, (o as { currencyCode?: string }).currencyCode || 'INR')}</span>
                    </div>
                    <div style={{ color: 'var(--muted)', fontSize: 12 }}>
                      {new Date(o.createdAt).toLocaleString()} · {o.paymentMethod} ({o.paymentStatus}) · {o.orderStatus}
                    </div>
                    <div style={{ marginTop: 4, paddingTop: 6, borderTop: '1px solid var(--border)', fontSize: 12 }}>
                      {o.items.map((it) => (
                        <div key={it.id}>
                          • {it.productName}
                          {it.variantName ? ` (${it.variantName})` : ''} × {it.quantity} — ₹
                          {((it.unitPricePaise * it.quantity) / 100).toFixed(2)}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
    </div>
  );
}
