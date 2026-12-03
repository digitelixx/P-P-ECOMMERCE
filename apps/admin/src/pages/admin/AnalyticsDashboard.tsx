import { BarChart3, Download, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { type AnalyticsReport, getAnalytics } from '../../lib/api';
import { formatMoney } from '../../lib/currency';

export function AnalyticsDashboard({ token }: { token: string }) {
  const [range, setRange] = useState<'today' | '7d' | '30d' | 'all'>('30d');
  const [report, setReport] = useState<AnalyticsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load(selectedRange = range) {
    setLoading(true);
    setError(null);
    try {
      setReport(await getAnalytics(token, selectedRange));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(range);
  }, [token, range]);

  function exportCsv() {
    if (!report) return;
    const rows = [
      ['Product Name', 'Units Sold', 'Revenue (INR)'],
      ...report.topProducts.map((p) => [
        `"${p.productName.replace(/"/g, '""')}"`,
        String(p.quantity),
        (p.revenuePaise / 100).toFixed(2),
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <BarChart3 size={18} />
          <h2 style={{ margin: 0, fontSize: 18 }}>Analytics &amp; Reports</h2>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(['today', '7d', '30d', 'all'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                border: '1px solid var(--border)',
                background: range === r ? 'var(--accent)' : '#fff',
                color: range === r ? '#fff' : 'var(--ink)',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {r === 'today' ? 'Today' : r === '7d' ? '7 Days' : r === '30d' ? '30 Days' : 'All Time'}
            </button>
          ))}
          <button
            type="button"
            onClick={() => load(range)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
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
            disabled={!report}
            onClick={exportCsv}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 6,
              border: 'none',
              background: '#16a34a',
              color: '#fff',
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '10px 14px', borderRadius: 8, fontSize: 13 }}>
          {error}
        </div>
      )}

      {loading || !report ? (
        <div style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>Loading analytics...</div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
            {[
              { label: 'Net Revenue', value: formatMoney(report.totalRevenuePaise), color: '#16a34a' },
              { label: 'Total Orders', value: report.totalOrders, color: 'var(--ink)' },
              { label: 'Delivered', value: report.deliveredOrders, color: '#2563eb' },
              { label: 'Avg Order Value', value: formatMoney(report.avgOrderValuePaise), color: '#d97706' },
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

          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 16 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 15 }}>Top-Selling Products</h3>
            {report.topProducts.length === 0 ? (
              <div style={{ color: 'var(--muted)', fontSize: 13 }}>No sales data in this period.</div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--muted)' }}>
                    <th style={{ padding: '8px 12px' }}>Product</th>
                    <th style={{ padding: '8px 12px' }}>Units Sold</th>
                    <th style={{ padding: '8px 12px' }}>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {report.topProducts.map((p) => (
                    <tr key={p.productName} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '8px 12px', fontWeight: 600 }}>{p.productName}</td>
                      <td style={{ padding: '8px 12px' }}>{p.quantity}</td>
                      <td style={{ padding: '8px 12px' }}>{formatMoney(p.revenuePaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
