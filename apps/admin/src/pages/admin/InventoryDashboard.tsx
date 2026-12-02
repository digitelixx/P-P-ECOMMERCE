import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { InventoryItemRecord, adjustInventory, listInventory } from '../../lib/api';

export function InventoryDashboard({ token }: { token: string }) {
  const [items, setItems] = useState<InventoryItemRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 25;

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setItems(await listInventory(token));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load inventory');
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

  async function updateStock(item: InventoryItemRecord, nextStock: number) {
    const safe = Math.max(0, Math.floor(nextStock));
    try {
      await adjustInventory(token, { type: item.type, id: item.id, stock: safe });
      setItems((prev) =>
        prev.map((i) => (i.id === item.id && i.type === item.type ? { ...i, stock: safe } : i)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update stock');
    }
  }

  const filtered = items.filter((item) => {
    if (stockFilter === 'out' && item.stock > 0) return false;
    if (stockFilter === 'low' && (item.stock <= 0 || item.stock > 5)) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.productName.toLowerCase().includes(q) ||
      (item.sku || '').toLowerCase().includes(q)
    );
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
        {[
          { label: 'Total SKUs', value: items.length, color: 'var(--ink)' },
          { label: 'In Stock', value: items.filter((i) => i.stock > 5).length, color: '#16a34a' },
          { label: 'Low Stock', value: items.filter((i) => i.stock > 0 && i.stock <= 5).length, color: '#d97706' },
          { label: 'Out of Stock', value: items.filter((i) => i.stock <= 0).length, color: '#dc2626' },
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
              placeholder="Search Product, Variant, SKU..."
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
            value={stockFilter}
            onChange={(e) => {
              setStockFilter(e.target.value as 'all' | 'low' | 'out');
              setPage(1);
            }}
            style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6, fontSize: 13, background: '#f8fafc' }}
          >
            <option value="all">All Stock ({items.length})</option>
            <option value="low">Low Stock (1–5)</option>
            <option value="out">Out of Stock (0)</option>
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
      {loading && <div style={{ fontSize: 14, padding: '10px 18px' }}>Loading inventory...</div>}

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
              <th style={{ padding: '12px 18px' }}>Item</th>
              <th style={{ padding: '12px 18px' }}>SKU</th>
              <th style={{ padding: '12px 18px' }}>Status</th>
              <th style={{ padding: '12px 18px' }}>Stock</th>
              <th style={{ padding: '12px 18px', textAlign: 'right' }}>Quick Adjust</th>
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ padding: 24, color: 'var(--muted)', textAlign: 'center' }}>
                  No inventory items found.
                </td>
              </tr>
            ) : (
              paged.map((item) => {
                const badge =
                  item.stock <= 0
                    ? { label: 'Out of Stock', bg: '#fee2e2', color: '#991b1b' }
                    : item.stock <= 5
                      ? { label: 'Low Stock', bg: '#fef3c7', color: '#92400e' }
                      : { label: 'In Stock', bg: '#dcfce7', color: '#166534' };
                return (
                  <tr key={`${item.type}-${item.id}`} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '12px 18px' }}>
                      <div style={{ fontWeight: 500 }}>
                        {item.type === 'variant' ? `${item.productName} — ${item.name}` : item.name}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase' }}>
                        {item.type}
                      </div>
                    </td>
                    <td style={{ padding: '12px 18px', color: 'var(--muted)' }}>{item.sku || '—'}</td>
                    <td style={{ padding: '12px 18px' }}>
                      <span
                        style={{
                          fontSize: 12,
                          padding: '3px 10px',
                          borderRadius: 999,
                          background: badge.bg,
                          color: badge.color,
                          fontWeight: 600,
                        }}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td style={{ padding: '12px 18px', fontWeight: 700 }}>
                      <input
                        type="number"
                        min="0"
                        defaultValue={item.stock}
                        key={`${item.type}-${item.id}-${item.stock}`}
                        onBlur={(e) => {
                          const val = Number(e.target.value);
                          if (!Number.isNaN(val) && val !== item.stock) updateStock(item, val);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const val = Number((e.target as HTMLInputElement).value);
                            if (!Number.isNaN(val) && val !== item.stock) updateStock(item, val);
                          }
                        }}
                        style={{
                          width: 72,
                          padding: '4px 8px',
                          border: '1px solid var(--border)',
                          borderRadius: 6,
                          fontWeight: 700,
                        }}
                      />
                    </td>
                    <td style={{ padding: '12px 18px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                        <button
                          type="button"
                          onClick={() => updateStock(item, item.stock - 1)}
                          style={{ padding: '4px 10px', border: '1px solid var(--border)', borderRadius: 6, background: '#f8fafc' }}
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() => updateStock(item, item.stock + 1)}
                          style={{ padding: '4px 10px', border: '1px solid var(--border)', borderRadius: 6, background: '#f8fafc' }}
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          onClick={() => updateStock(item, item.stock + 10)}
                          style={{ padding: '4px 10px', border: '1px solid var(--border)', borderRadius: 6, background: '#eff6ff', color: 'var(--accent)', fontWeight: 600 }}
                        >
                          +10
                        </button>
                      </div>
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
            Page {currentPage} of {totalPages} ({filtered.length} items)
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
    </div>
    </div>
  );
}
