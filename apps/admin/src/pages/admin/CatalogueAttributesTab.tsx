import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { type AttributeRecord, createAttribute, deleteAttribute, listAttributes } from '../../lib/api';

const ATTR_TYPES = ['TEXT', 'NUMBER', 'BOOLEAN', 'DATE', 'SELECT', 'MULTI_SELECT', 'MEASUREMENT'] as const;

export function CatalogueAttributesTab({ token }: { token: string }) {
  const [attributes, setAttributes] = useState<AttributeRecord[]>([]);
  const [name, setName] = useState('');
  const [type, setType] = useState<string>('TEXT');
  const [optionsText, setOptionsText] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      setAttributes(await listAttributes(token));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    load();
  }, [token]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const options = optionsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const created = await createAttribute(token, { name, type, options: options.length ? options : undefined });
      setAttributes((prev) => [...prev, created]);
      setName('');
      setOptionsText('');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <form onSubmit={handleAdd} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', background: 'var(--surface)', padding: 14, borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Attribute Name (e.g. Color, RAM) *" style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6, flex: '1 1 180px' }} />
        <select value={type} onChange={(e) => setType(e.target.value)} style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}>
          {ATTR_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        {(type === 'SELECT' || type === 'MULTI_SELECT') && (
          <input value={optionsText} onChange={(e) => setOptionsText(e.target.value)} placeholder="Options (comma-separated: Red, Blue)" style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6, flex: '2 1 220px' }} />
        )}
        <button type="submit" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 6, border: 'none', background: 'var(--accent)', color: '#fff', fontWeight: 600 }}>
          <Plus size={14} /> Add Attribute
        </button>
      </form>

      {error && <div style={{ color: '#b91c1c', fontSize: 13 }}>{error}</div>}

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--muted)' }}>
              <th style={{ padding: '12px 16px' }}>Name</th>
              <th style={{ padding: '12px 16px' }}>Code</th>
              <th style={{ padding: '12px 16px' }}>Type</th>
              <th style={{ padding: '12px 16px' }}>Options</th>
              <th style={{ padding: '12px 16px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {attributes.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>No attributes yet.</td></tr>
            ) : (
              attributes.map((a) => (
                <tr key={a.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 600 }}>{a.name}</td>
                  <td style={{ padding: '12px 16px', color: 'var(--muted)' }}>{a.code}</td>
                  <td style={{ padding: '12px 16px' }}>{a.type}</td>
                  <td style={{ padding: '12px 16px' }}>{a.options?.map((o) => o.value).join(', ') || '—'}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <button type="button" onClick={async () => { await deleteAttribute(token, a.id); setAttributes((p) => p.filter((x) => x.id !== a.id)); }} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}>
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
