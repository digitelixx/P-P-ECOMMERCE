import { LifeBuoy, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { listSupportTickets, type SupportTicketRecord, updateSupportTicket } from '../../lib/api';

export function SupportDashboard({ token }: { token: string }) {
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  async function load() {
    setLoading(true);
    try {
      const data = await listSupportTickets(token);
      setTickets(data);
      const d: Record<string, string> = {};
      for (const t of data) d[t.id] = t.adminNotes ?? '';
      setNotesDraft(d);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [token]);

  async function handleUpdate(id: string, payload: { status?: string; adminNotes?: string | null }) {
    const updated = await updateSupportTicket(token, id, payload);
    setTickets((prev) => prev.map((t) => (t.id === id ? updated : t)));
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <LifeBuoy size={18} />
          <h2 style={{ margin: 0, fontSize: 18 }}>Customer Support ({tickets.length})</h2>
        </div>
        <button type="button" onClick={load} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 6, border: '1px solid var(--border)', background: '#fff', fontSize: 13 }}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
        {[
          { label: 'Open', value: tickets.filter((t) => t.status === 'OPEN').length, color: '#dc2626' },
          { label: 'In Progress', value: tickets.filter((t) => t.status === 'IN_PROGRESS').length, color: '#d97706' },
          { label: 'Resolved', value: tickets.filter((t) => t.status === 'RESOLVED').length, color: '#16a34a' },
        ].map((c) => (
          <div key={c.label} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '12px 16px' }}>
            <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 500 }}>{c.label}</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: c.color, marginTop: 4 }}>{c.value}</div>
          </div>
        ))}
      </div>

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--muted)' }}>
              <th style={{ padding: '12px 16px' }}>Customer</th>
              <th style={{ padding: '12px 16px' }}>Category</th>
              <th style={{ padding: '12px 16px' }}>Message</th>
              <th style={{ padding: '12px 16px' }}>Admin Notes</th>
              <th style={{ padding: '12px 16px' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>Loading tickets...</td></tr>
            ) : tickets.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>No support tickets yet.</td></tr>
            ) : (
              tickets.map((t) => (
                <tr key={t.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 600 }}>{t.customerName}</div>
                    <div style={{ color: 'var(--muted)', fontSize: 12 }}>{t.customerContact}</div>
                    {t.orderNumber && <div style={{ color: '#2563eb', fontSize: 12 }}>Order: {t.orderNumber}</div>}
                  </td>
                  <td style={{ padding: '12px 16px' }}>{t.category}</td>
                  <td style={{ padding: '12px 16px', maxWidth: 260 }}>{t.message}</td>
                  <td style={{ padding: '12px 16px', minWidth: 200 }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input type="text" value={notesDraft[t.id] ?? ''} onChange={(e) => setNotesDraft((p) => ({ ...p, [t.id]: e.target.value }))} placeholder="Internal note..." style={{ flex: 1, padding: '5px 8px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 12 }} />
                      <button type="button" onClick={() => handleUpdate(t.id, { adminNotes: notesDraft[t.id]?.trim() || null })} style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid var(--border)', background: '#f8fafc', fontSize: 12, fontWeight: 600 }}>Save</button>
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <select value={t.status} onChange={(e) => handleUpdate(t.id, { status: e.target.value })} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 12, fontWeight: 600 }}>
                      <option value="OPEN">OPEN</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="RESOLVED">RESOLVED</option>
                    </select>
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
