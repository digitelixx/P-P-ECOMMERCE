import { Bell, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  listNotificationLogs,
  type ModuleSettings,
  type NotificationLogRecord,
  saveNotificationConfig,
  sendTestNotification,
} from '../../lib/api';

export function NotificationsDashboard({
  token,
  settings,
  onUpdated,
}: {
  token: string;
  settings: ModuleSettings;
  onUpdated: (s: ModuleSettings) => void;
}) {
  const parsed = (() => {
    try {
      return settings.notificationConfig ? JSON.parse(settings.notificationConfig) : {};
    } catch {
      return {};
    }
  })();

  const [emailEnabled, setEmailEnabled] = useState(Boolean(parsed.emailEnabled));
  const [whatsappEnabled, setWhatsappEnabled] = useState(Boolean(parsed.whatsappEnabled));
  const [smsEnabled, setSmsEnabled] = useState(Boolean(parsed.smsEnabled));
  const [logs, setLogs] = useState<NotificationLogRecord[]>([]);
  const [saving, setSaving] = useState(false);

  async function loadLogs() {
    setLogs(await listNotificationLogs(token));
  }

  useEffect(() => {
    loadLogs();
  }, [token]);

  async function handleSave() {
    setSaving(true);
    try {
      const updated = await saveNotificationConfig(
        token,
        JSON.stringify({ emailEnabled, whatsappEnabled, smsEnabled }),
      );
      onUpdated(updated);
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    const log = await sendTestNotification(token, 'EMAIL', 'admin@example.com');
    setLogs((prev) => [log, ...prev]);
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Bell size={18} />
          <h2 style={{ margin: 0, fontSize: 18 }}>Notifications &amp; Logs</h2>
        </div>
        <button type="button" onClick={handleTest} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 6, border: '1px solid var(--border)', background: '#fff', fontSize: 13, fontWeight: 600 }}>
          <Send size={14} /> Send Test Log
        </button>
      </div>

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 16, display: 'grid', gap: 10 }}>
        <strong style={{ fontSize: 14 }}>Active Channels</strong>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13 }}>
          <label><input type="checkbox" checked={emailEnabled} onChange={(e) => setEmailEnabled(e.target.checked)} /> Email</label>
          <label><input type="checkbox" checked={whatsappEnabled} onChange={(e) => setWhatsappEnabled(e.target.checked)} /> WhatsApp</label>
          <label><input type="checkbox" checked={smsEnabled} onChange={(e) => setSmsEnabled(e.target.checked)} /> SMS</label>
        </div>
        <button type="button" disabled={saving} onClick={handleSave} style={{ justifySelf: 'start', padding: '7px 14px', borderRadius: 6, border: 'none', background: 'var(--accent)', color: '#fff', fontWeight: 600, fontSize: 13 }}>
          {saving ? 'Saving...' : 'Save Channel Settings'}
        </button>
      </div>

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--muted)' }}>
              <th style={{ padding: '12px 16px' }}>Channel</th>
              <th style={{ padding: '12px 16px' }}>Recipient</th>
              <th style={{ padding: '12px 16px' }}>Event</th>
              <th style={{ padding: '12px 16px' }}>Status</th>
              <th style={{ padding: '12px 16px' }}>Date</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>No notification logs yet.</td></tr>
            ) : (
              logs.map((l) => (
                <tr key={l.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 600 }}>{l.channel}</td>
                  <td style={{ padding: '12px 16px' }}>{l.recipient}</td>
                  <td style={{ padding: '12px 16px' }}>{l.event}</td>
                  <td style={{ padding: '12px 16px', color: l.status === 'SENT' ? '#16a34a' : '#dc2626', fontWeight: 600 }}>{l.status}</td>
                  <td style={{ padding: '12px 16px', color: 'var(--muted)' }}>{new Date(l.createdAt).toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
