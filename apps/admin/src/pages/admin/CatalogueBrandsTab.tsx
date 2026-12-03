import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { type BrandRecord, createBrand, deleteBrand, listBrands } from '../../lib/api';

export function CatalogueBrandsTab({ token }: { token: string }) {
  const [brands, setBrands] = useState<BrandRecord[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      setBrands(await listBrands(token));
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
      const created = await createBrand(token, { name, description: description || undefined });
      setBrands((prev) => [...prev, created]);
      setName('');
      setDescription('');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <form onSubmit={handleAdd} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', background: 'var(--surface)', padding: 14, borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Brand Name *" style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6, flex: '1 1 180px' }} />
        <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description (optional)" style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6, flex: '2 1 240px' }} />
        <button type="submit" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 6, border: 'none', background: 'var(--accent)', color: '#fff', fontWeight: 600 }}>
          <Plus size={14} /> Add Brand
        </button>
      </form>

      {error && <div style={{ color: '#b91c1c', fontSize: 13 }}>{error}</div>}

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--muted)' }}>
              <th style={{ padding: '12px 16px' }}>Name</th>
              <th style={{ padding: '12px 16px' }}>Slug</th>
              <th style={{ padding: '12px 16px' }}>Description</th>
              <th style={{ padding: '12px 16px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {brands.length === 0 ? (
              <tr><td colSpan={4} style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>No brands yet.</td></tr>
            ) : (
              brands.map((b) => (
                <tr key={b.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 600 }}>{b.name}</td>
                  <td style={{ padding: '12px 16px', color: 'var(--muted)' }}>{b.slug}</td>
                  <td style={{ padding: '12px 16px' }}>{b.description || '—'}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <button type="button" onClick={async () => { await deleteBrand(token, b.id); setBrands((p) => p.filter((x) => x.id !== b.id)); }} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}>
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
