import { FormEvent, useEffect, useState } from 'react';
import { Pencil, Printer, Search, X } from 'lucide-react';
import { OrderRecord, listOrders, updateOrder } from '../../lib/api';
import { formatMoney } from '../../lib/currency';

const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export function OrdersDashboard({ token }: { token: string }) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 25;

  const [editingOrder, setEditingOrder] = useState<OrderRecord | null>(null);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [notes, setNotes] = useState('');

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setOrders(await listOrders(token));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load orders');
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

  async function handleUpdate(
    id: string,
    payload: { orderStatus?: string; paymentStatus?: string; trackingNumber?: string | null; notes?: string | null },
  ) {
    try {
      const updated = await updateOrder(token, id, payload);
      setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update order');
    }
  }

  async function handleSaveDetails(e: FormEvent) {
    e.preventDefault();
    if (!editingOrder) return;
    await handleUpdate(editingOrder.id, {
      trackingNumber: trackingNumber.trim() || null,
      notes: notes.trim() || null,
    });
    setEditingOrder(null);
  }

  function printOrder(order: OrderRecord) {
    const win = window.open('', '_blank', 'width=700,height=800');
    if (!win) return;
    const itemsHtml = order.items
      .map(
        (it) =>
          `<tr><td style="padding:6px 0">${it.productName}${it.variantName ? ` (${it.variantName})` : ''}</td><td style="text-align:center">${it.quantity}</td><td style="text-align:right">₹${((it.unitPricePaise * it.quantity) / 100).toFixed(2)}</td></tr>`,
      )
      .join('');
    win.document.write(`
      <html><head><title>Order ${order.orderNumber}</title></head>
      <body style="font-family:system-ui,sans-serif;padding:24px;color:#111827">
        <h2 style="margin:0 0 4px">Order ${order.orderNumber}</h2>
        <p style="margin:0 0 16px;color:#6b7280;font-size:13px">${new Date(order.createdAt).toLocaleString()}</p>
        <p><strong>Customer:</strong> ${order.customerName} (${order.customerPhone})<br/><strong>Address:</strong> ${order.shippingAddress}</p>
        <p><strong>Payment:</strong> ${order.paymentMethod} (${order.paymentStatus})${order.utrNumber ? ` · UTR: ${order.utrNumber}` : ''}</p>
        ${order.trackingNumber ? `<p><strong>Tracking:</strong> ${order.trackingNumber}</p>` : ''}
        <table style="width:100%;border-collapse:collapse;margin-top:16px;border-top:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb">
          <thead><tr style="border-bottom:1px solid #e5e7eb;text-align:left"><th style="padding:8px 0">Item</th><th style="text-align:center">Qty</th><th style="text-align:right">Amount</th></tr></thead>
          <tbody>${itemsHtml}</tbody>
        </table>
        <h3 style="text-align:right;margin-top:16px">Total: ₹${(order.totalPaise / 100).toFixed(2)}</h3>
      </body></html>
    `);
    win.document.close();
    win.print();
  }

  const filtered = orders.filter((o) => {
    if (statusFilter && o.orderStatus !== statusFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.toLowerCase().includes(q)
    );
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
        {[
          { label: 'Total Orders', value: orders.length, color: 'var(--ink)' },
          { label: 'Pending', value: orders.filter((o) => o.orderStatus === 'PENDING').length, color: '#d97706' },
          { label: 'Delivered', value: orders.filter((o) => o.orderStatus === 'DELIVERED').length, color: '#16a34a' },
          {
            label: 'Total Revenue',
            value: formatMoney(orders.filter((o) => o.orderStatus !== 'CANCELLED').reduce((s, o) => s + o.totalPaise, 0)),
            color: '#2563eb',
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
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--muted)' }} />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search Order #, Name, Phone..."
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

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6, fontSize: 13, background: '#f8fafc' }}
          >
            <option value="">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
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
      {loading && <div style={{ fontSize: 14, padding: '10px 18px' }}>Loading orders...</div>}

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
              <th style={{ padding: '12px 18px' }}>Order #</th>
              <th style={{ padding: '12px 18px' }}>Customer</th>
              <th style={{ padding: '12px 18px' }}>Items</th>
              <th style={{ padding: '12px 18px' }}>Total</th>
              <th style={{ padding: '12px 18px' }}>Payment</th>
              <th style={{ padding: '12px 18px' }}>Order Status</th>
              <th style={{ padding: '12px 18px', textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: 24, color: 'var(--muted)', textAlign: 'center' }}>
                  No orders found.
                </td>
              </tr>
            ) : (
              paged.map((order) => (
                <tr key={order.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '12px 18px', fontWeight: 600 }}>
                    <div>{order.orderNumber}</div>
                    {order.trackingNumber && (
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>Track: {order.trackingNumber}</div>
                    )}
                  </td>
                  <td style={{ padding: '12px 18px' }}>
                    <div style={{ fontWeight: 500 }}>{order.customerName}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>{order.customerPhone}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>{order.shippingAddress}</div>
                  </td>
                  <td style={{ padding: '12px 18px', fontSize: 13 }}>
                    {order.items.map((it) => (
                      <div key={it.id}>
                        {it.productName}
                        {it.variantName ? ` (${it.variantName})` : ''} × {it.quantity}
                      </div>
                    ))}
                    {order.notes && (
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>Note: {order.notes}</div>
                    )}
                  </td>
                  <td style={{ padding: '12px 18px', fontWeight: 600 }}>
                    {formatMoney(order.totalPaise, (order as OrderRecord & { currencyCode?: string }).currencyCode || 'INR')}
                  </td>
                  <td style={{ padding: '12px 18px' }}>
                    <div style={{ fontSize: 12, fontWeight: 600 }}>{order.paymentMethod}</div>
                    {order.utrNumber && (
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>UTR: {order.utrNumber}</div>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdate(order.id, {
                          paymentStatus: order.paymentStatus === 'PAID' ? 'PENDING' : 'PAID',
                        })
                      }
                      style={{
                        marginTop: 4,
                        fontSize: 11,
                        padding: '2px 8px',
                        borderRadius: 999,
                        border: 'none',
                        background: order.paymentStatus === 'PAID' ? '#dcfce7' : '#fef3c7',
                        color: order.paymentStatus === 'PAID' ? '#166534' : '#92400e',
                        fontWeight: 600,
                      }}
                    >
                      {order.paymentStatus}
                    </button>
                  </td>
                  <td style={{ padding: '12px 18px' }}>
                    <select
                      value={order.orderStatus}
                      onChange={(e) => handleUpdate(order.id, { orderStatus: e.target.value })}
                      style={{
                        padding: '6px 8px',
                        border: '1px solid var(--border)',
                        borderRadius: 6,
                        fontSize: 13,
                      }}
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: '12px 18px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingOrder(order);
                        setTrackingNumber(order.trackingNumber || '');
                        setNotes(order.notes || '');
                      }}
                      title="Edit Tracking & Notes"
                      style={{ background: 'none', border: 'none', color: 'var(--accent)', padding: 4, marginRight: 6 }}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => printOrder(order)}
                      title="Print Packing Slip"
                      style={{ background: 'none', border: 'none', color: 'var(--ink)', padding: 4 }}
                    >
                      <Printer size={16} />
                    </button>
                  </td>
                </tr>
              ))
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
            Page {currentPage} of {totalPages} ({filtered.length} orders)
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

      {editingOrder && (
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
          <form
            onSubmit={handleSaveDetails}
            style={{
              background: 'var(--surface)',
              borderRadius: 'var(--radius)',
              width: '100%',
              maxWidth: 440,
              padding: 22,
              display: 'grid',
              gap: 12,
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h4 style={{ margin: 0, fontSize: 16 }}>Order {editingOrder.orderNumber}</h4>
              <button type="button" onClick={() => setEditingOrder(null)} style={{ background: 'none', border: 'none', padding: 4 }}>
                <X size={18} />
              </button>
            </div>
            <input
              type="text"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="Courier / Tracking Number (optional)"
              style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
            />
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Admin Notes (optional)"
              style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6, font: 'inherit' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                style={{ padding: '8px 14px', background: '#f8fafc', border: '1px solid var(--border)', borderRadius: 6 }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{ padding: '8px 16px', background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600 }}
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
    </div>
  );
}
