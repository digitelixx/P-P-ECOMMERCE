import { Trash2, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { type CatalogueItem, listCatalogue } from '../../lib/api';

interface MediaItem {
  id: string;
  productId: string;
  fileKey: string;
  fileType: string;
  altText: string | null;
  sortOrder: number;
}

export function CatalogueMediaTab({ token }: { token: string }) {
  const [products, setProducts] = useState<CatalogueItem[]>([]);
  const [productId, setProductId] = useState('');
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listCatalogue(token, 'products').then((p) => {
      setProducts(p);
      if (p.length > 0) setProductId(p[0].id);
    });
  }, [token]);

  async function loadMedia(pid: string) {
    if (!pid) return;
    const res = await fetch(`/api/catalogue/media?productId=${encodeURIComponent(pid)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setMedia(await res.json());
  }

  useEffect(() => {
    loadMedia(productId);
  }, [productId]);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !productId) return;
    setError(null);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('productId', productId);
    const res = await fetch('/api/catalogue/media/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });
    if (!res.ok) {
      setError('Upload failed');
      return;
    }
    setFile(null);
    await loadMedia(productId);
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <form onSubmit={handleUpload} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', background: 'var(--surface)', padding: 14, borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
        <select value={productId} onChange={(e) => setProductId(e.target.value)} style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <button type="submit" disabled={!file || !productId} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 6, border: 'none', background: 'var(--accent)', color: '#fff', fontWeight: 600 }}>
          <Upload size={14} /> Upload Media
        </button>
      </form>

      {error && <div style={{ color: '#b91c1c', fontSize: 13 }}>{error}</div>}

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--muted)' }}>
              <th style={{ padding: '12px 16px' }}>File Key</th>
              <th style={{ padding: '12px 16px' }}>Type</th>
              <th style={{ padding: '12px 16px' }}>Alt Text</th>
              <th style={{ padding: '12px 16px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {media.length === 0 ? (
              <tr><td colSpan={4} style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>No media uploaded for this product.</td></tr>
            ) : (
              media.map((m) => (
                <tr key={m.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 600 }}>{m.fileKey}</td>
                  <td style={{ padding: '12px 16px', color: 'var(--muted)' }}>{m.fileType}</td>
                  <td style={{ padding: '12px 16px' }}>{m.altText || '—'}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/catalogue/media/${m.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
                        setMedia((p) => p.filter((x) => x.id !== m.id));
                      }}
                      style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}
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
