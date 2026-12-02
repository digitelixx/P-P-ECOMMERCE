import { RefreshCw, Star, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { deleteReview, listReviews, type ReviewRecord, updateReview } from '../../lib/api';

export function ReviewsDashboard({ token }: { token: string }) {
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({});

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await listReviews(token);
      setReviews(data);
      const drafts: Record<string, string> = {};
      for (const r of data) drafts[r.id] = r.adminReply ?? '';
      setReplyDraft(drafts);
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

  async function handleUpdate(id: string, payload: { status?: string; adminReply?: string | null }) {
    try {
      const updated = await updateReview(token, id, payload);
      setReviews((prev) => prev.map((r) => (r.id === id ? updated : r)));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteReview(token, id);
      setReviews((prev) => prev.filter((r) => r.id !== id));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Star size={18} />
          <h2 style={{ margin: 0, fontSize: 18 }}>Reviews &amp; Ratings ({reviews.length})</h2>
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
        {[
          { label: 'Total Reviews', value: reviews.length, color: 'var(--ink)' },
          { label: 'Pending', value: reviews.filter((r) => r.status === 'PENDING').length, color: '#d97706' },
          { label: 'Approved', value: reviews.filter((r) => r.status === 'APPROVED').length, color: '#16a34a' },
          { label: 'Rejected', value: reviews.filter((r) => r.status === 'REJECTED').length, color: '#dc2626' },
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

      {error && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '10px 14px', borderRadius: 8, fontSize: 13 }}>
          {error}
        </div>
      )}

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--muted)' }}>
              <th style={{ padding: '12px 16px' }}>Product</th>
              <th style={{ padding: '12px 16px' }}>Customer</th>
              <th style={{ padding: '12px 16px' }}>Rating &amp; Comment</th>
              <th style={{ padding: '12px 16px' }}>Admin Reply</th>
              <th style={{ padding: '12px 16px' }}>Status</th>
              <th style={{ padding: '12px 16px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>Loading reviews...</td>
              </tr>
            ) : reviews.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>No reviews yet.</td>
              </tr>
            ) : (
              reviews.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 600 }}>{r.productName}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <div>{r.customerName}</div>
                    {r.customerPhone && <div style={{ color: 'var(--muted)', fontSize: 12 }}>{r.customerPhone}</div>}
                  </td>
                  <td style={{ padding: '12px 16px', maxWidth: 260 }}>
                    <div style={{ color: '#d97706', fontWeight: 700 }}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</div>
                    <div style={{ marginTop: 4 }}>{r.comment}</div>
                  </td>
                  <td style={{ padding: '12px 16px', minWidth: 220 }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        type="text"
                        value={replyDraft[r.id] ?? ''}
                        onChange={(e) => setReplyDraft((prev) => ({ ...prev, [r.id]: e.target.value }))}
                        placeholder="Write a reply..."
                        style={{ flex: 1, padding: '5px 8px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 12 }}
                      />
                      <button
                        type="button"
                        onClick={() => handleUpdate(r.id, { adminReply: replyDraft[r.id]?.trim() || null })}
                        style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid var(--border)', background: '#f8fafc', fontSize: 12, fontWeight: 600 }}
                      >
                        Save
                      </button>
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <select
                      value={r.status}
                      onChange={(e) => handleUpdate(r.id, { status: e.target.value })}
                      style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 12, fontWeight: 600 }}
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="APPROVED">APPROVED</option>
                      <option value="REJECTED">REJECTED</option>
                    </select>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <button
                      type="button"
                      onClick={() => handleDelete(r.id)}
                      style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}
                      title="Delete review"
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
