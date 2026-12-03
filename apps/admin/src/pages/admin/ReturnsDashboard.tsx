import { RefreshCw, RotateCcw, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { listReturns, type ReturnRecord, updateReturnStatus } from '../../lib/api';

const RETURN_STATUSES = ['REQUESTED', 'APPROVED', 'PICKED_UP', 'REFUNDED', 'REJECTED'] as const;

export function ReturnsDashboard({ token }: { token: string }) {
  const [returns, setReturns] = useState<ReturnRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [resellableMap, setResellableMap] = useState<Record<string, boolean>>({});

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await listReturns(token);
      setReturns(data);
      const drafts: Record<string, string> = {};
      for (const r of data) drafts[r.id] = r.adminNotes ?? '';
      setNotesDraft(drafts);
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

  async function handleStatusChange(id: string, status: string) {
    setSavingId(id);
    setError(null);
    try {
      const updated = await updateReturnStatus(token, id, {
        status,
        resellable: Boolean(resellableMap[id]),
      });
      setReturns((prev) => prev.map((r) => (r.id === id ? updated : r)));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSavingId(null);
    }
  }

  async function handleSaveNotes(id: string) {
    setSavingId(id);
    setError(null);
    try {
      const updated = await updateReturnStatus(token, id, {
        adminNotes: notesDraft[id]?.trim() || null,
      });
      setReturns((prev) => prev.map((r) => (r.id === id ? updated : r)));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSavingId(null);
    }
  }

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      ALL: returns.length,
      REQUESTED: 0,
      APPROVED: 0,
      PICKED_UP: 0,
      REFUNDED: 0,
      REJECTED: 0,
    };
    for (const r of returns) {
      map[r.status] = (map[r.status] ?? 0) + 1;
    }
    return map;
  }, [returns]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return returns.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.orderNumber.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.customerPhone.toLowerCase().includes(q) ||
        r.productName.toLowerCase().includes(q)
      );
    });
  }, [returns, search, statusFilter]);

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <RotateCcw size={18} />
          <h2 style={{ margin: 0, fontSize: 18 }}>Return Requests ({returns.length})</h2>
        </div>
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
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
        {[
          { label: 'Pending Review', value: counts.REQUESTED, color: '#d97706', bg: '#fffbeb' },
          { label: 'In Pickup', value: counts.APPROVED + counts.PICKED_UP, color: '#2563eb', bg: '#eff6ff' },
          { label: 'Refunded', value: counts.REFUNDED, color: '#16a34a', bg: '#f0fdf4' },
          { label: 'Rejected', value: counts.REJECTED, color: '#dc2626', bg: '#fef2f2' },
        ].map((card) => (
          <div
            key={card.label}
            style={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: '12px 16px',
            }}
          >
            <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 500 }}>{card.label}</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: card.color, marginTop: 4 }}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* Search & Status Filter Pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ position: 'relative', minWidth: 260, flex: '1 1 260px', maxWidth: 380 }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Order #, customer, phone, product..."
            style={{
              width: '100%',
              padding: '8px 12px 8px 32px',
              border: '1px solid var(--border)',
              borderRadius: 8,
              fontSize: 13,
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {(['ALL', ...RETURN_STATUSES] as const).map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 999,
                  border: '1px solid var(--border)',
                  background: active ? 'var(--accent)' : '#fff',
                  color: active ? '#fff' : 'var(--ink)',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {status} ({counts[status] ?? 0})
              </button>
            );
          })}
        </div>
      </div>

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

      <div
        style={{
          background: 'var(--card)',
          border: '1px solid var(--border)',
          borderRadius: 10,
          overflowX: 'auto',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--muted)' }}>
              <th style={{ padding: '12px 16px' }}>Order #</th>
              <th style={{ padding: '12px 16px' }}>Customer</th>
              <th style={{ padding: '12px 16px' }}>Product</th>
              <th style={{ padding: '12px 16px' }}>Reason</th>
              <th style={{ padding: '12px 16px' }}>Admin Notes / Rejection Reason</th>
              <th style={{ padding: '12px 16px' }}>Date</th>
              <th style={{ padding: '12px 16px' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>
                  Loading return requests...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>
                  No matching return requests.
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 600 }}>{r.orderNumber}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <div>{r.customerName}</div>
                    <div style={{ color: 'var(--muted)', fontSize: 12 }}>{r.customerPhone}</div>
                  </td>
                  <td style={{ padding: '12px 16px' }}>{r.productName}</td>
                  <td style={{ padding: '12px 16px', maxWidth: 220 }}>{r.reason}</td>
                  <td style={{ padding: '12px 16px', minWidth: 220 }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        type="text"
                        value={notesDraft[r.id] ?? ''}
                        onChange={(e) => setNotesDraft((prev) => ({ ...prev, [r.id]: e.target.value }))}
                        placeholder="e.g. Tag removed / Outside 7-day window"
                        style={{
                          flex: 1,
                          padding: '5px 8px',
                          borderRadius: 6,
                          border: '1px solid var(--border)',
                          fontSize: 12,
                        }}
                      />
                      <button
                        type="button"
                        disabled={savingId === r.id}
                        onClick={() => handleSaveNotes(r.id)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: 6,
                          border: '1px solid var(--border)',
                          background: '#f8fafc',
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        Save
                      </button>
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--muted)' }}>
                    {new Date(r.createdAt).toLocaleDateString()}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--muted)' }} title="Restock item when marked REFUNDED">
                        <input
                          type="checkbox"
                          checked={Boolean(resellableMap[r.id])}
                          onChange={(e) => setResellableMap((prev) => ({ ...prev, [r.id]: e.target.checked }))}
                        />
                        Resellable
                      </label>
                      <select
                        value={r.status}
                        disabled={savingId === r.id}
                        onChange={(e) => handleStatusChange(r.id, e.target.value)}
                        style={{
                          padding: '6px 10px',
                          borderRadius: 6,
                          border: '1px solid var(--border)',
                          fontSize: 13,
                          fontWeight: 600,
                        }}
                      >
                        {RETURN_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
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
