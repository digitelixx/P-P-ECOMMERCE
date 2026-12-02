import { Plus, RefreshCw, Tag, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createCoupon, deleteCoupon, listCoupons, updateCoupon, type CouponRecord } from '../../lib/api';

export function CouponsDashboard({ token }: { token: string }) {
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [code, setCode] = useState('');
  const [type, setType] = useState<'PERCENT' | 'FLAT'>('PERCENT');
  const [value, setValue] = useState('10');
  const [minOrderRupees, setMinOrderRupees] = useState('0');
  const [maxDiscountRupees, setMaxDiscountRupees] = useState('');
  const [usageLimit, setUsageLimit] = useState('');
  const [expiresAt, setExpiresAt] = useState('');

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setCoupons(await listCoupons(token));
    } catch (e) {
      setError((e as Error).message);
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

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const created = await createCoupon(token, {
        code,
        type,
        value: type === 'FLAT' ? Math.round(Number(value) * 100) : Math.round(Number(value)),
        minOrderPaise: Math.round(Number(minOrderRupees || 0) * 100),
        maxDiscountPaise: maxDiscountRupees ? Math.round(Number(maxDiscountRupees) * 100) : null,
        usageLimit: usageLimit ? Math.round(Number(usageLimit)) : null,
        expiresAt: expiresAt || null,
        isActive: true,
      });
      setCoupons((prev) => [created, ...prev]);
      setCode('');
      setShowForm(false);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleToggle(c: CouponRecord) {
    try {
      const updated = await updateCoupon(token, c.id, { isActive: !c.isActive });
      setCoupons((prev) => prev.map((x) => (x.id === c.id ? updated : x)));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteCoupon(token, id);
      setCoupons((prev) => prev.filter((x) => x.id !== id));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Tag size={18} />
          <h2 style={{ margin: 0, fontSize: 18 }}>Coupons &amp; Discounts ({coupons.length})</h2>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={load}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 12px',
              borderRadius: 6,
              border: '1px solid var(--border)',
              background: '#fff',
              fontSize: 13,
            }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 14px',
              borderRadius: 6,
              border: 'none',
              background: 'var(--accent)',
              color: '#fff',
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            <Plus size={14} /> New Coupon
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
        {[
          { label: 'Total Coupons', value: coupons.length, color: 'var(--ink)' },
          { label: 'Active', value: coupons.filter((c) => c.isActive).length, color: '#16a34a' },
          { label: 'Total Uses', value: coupons.reduce((s, c) => s + c.usedCount, 0), color: '#2563eb' },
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

      {showForm && (
        <form
          onSubmit={handleCreate}
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: 16,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 10,
            alignItems: 'end',
          }}
        >
          <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 600 }}>
            Code *
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="SAVE10"
              style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
            />
          </label>
          <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 600 }}>
            Type
            <select
              value={type}
              onChange={(e) => setType(e.target.value as 'PERCENT' | 'FLAT')}
              style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
            >
              <option value="PERCENT">Percentage (%)</option>
              <option value="FLAT">Flat (₹)</option>
            </select>
          </label>
          <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 600 }}>
            {type === 'PERCENT' ? 'Discount (%)' : 'Discount (₹)'} *
            <input
              type="number"
              required
              min="1"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
            />
          </label>
          <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 600 }}>
            Min Order (₹)
            <input
              type="number"
              min="0"
              value={minOrderRupees}
              onChange={(e) => setMinOrderRupees(e.target.value)}
              style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
            />
          </label>
          <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 600 }}>
            Max Discount (₹)
            <input
              type="number"
              min="1"
              value={maxDiscountRupees}
              onChange={(e) => setMaxDiscountRupees(e.target.value)}
              placeholder="Optional"
              style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
            />
          </label>
          <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 600 }}>
            Usage Limit
            <input
              type="number"
              min="1"
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
              placeholder="Unlimited"
              style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
            />
          </label>
          <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 600 }}>
            Expires At
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
            />
          </label>
          <button
            type="submit"
            style={{
              padding: '8px 16px',
              borderRadius: 6,
              border: 'none',
              background: 'var(--accent)',
              color: '#fff',
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            Create Coupon
          </button>
        </form>
      )}

      {error && (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            padding: '10px 14px',
            borderRadius: 8,
            fontSize: 13,
          }}
        >
          {error}
        </div>
      )}

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--muted)' }}>
              <th style={{ padding: '12px 16px' }}>Code</th>
              <th style={{ padding: '12px 16px' }}>Discount</th>
              <th style={{ padding: '12px 16px' }}>Min Order</th>
              <th style={{ padding: '12px 16px' }}>Used</th>
              <th style={{ padding: '12px 16px' }}>Expires</th>
              <th style={{ padding: '12px 16px' }}>Status</th>
              <th style={{ padding: '12px 16px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>Loading coupons...</td>
              </tr>
            ) : coupons.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>No coupons yet.</td>
              </tr>
            ) : (
              coupons.map((c) => (
                <tr key={c.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 700 }}>{c.code}</td>
                  <td style={{ padding: '12px 16px' }}>
                    {c.type === 'PERCENT' ? `${c.value}%` : `₹${(c.value / 100).toFixed(0)}`}
                    {c.maxDiscountPaise ? ` (max ₹${(c.maxDiscountPaise / 100).toFixed(0)})` : ''}
                  </td>
                  <td style={{ padding: '12px 16px' }}>₹{(c.minOrderPaise / 100).toFixed(0)}</td>
                  <td style={{ padding: '12px 16px' }}>
                    {c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--muted)' }}>
                    {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : 'Never'}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <button
                      type="button"
                      onClick={() => handleToggle(c)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 999,
                        border: 'none',
                        background: c.isActive ? '#dcfce7' : '#f3f4f6',
                        color: c.isActive ? '#166534' : '#4b5563',
                        fontWeight: 600,
                        fontSize: 12,
                      }}
                    >
                      {c.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}
                      title="Delete coupon"
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
