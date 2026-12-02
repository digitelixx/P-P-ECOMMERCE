import { FileText, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  type CmsBannerRecord,
  type CmsPageRecord,
  createCmsBanner,
  createCmsPage,
  deleteCmsBanner,
  deleteCmsPage,
  listCmsBanners,
  listCmsPages,
  updateCmsBanner,
} from '../../lib/api';

export function CmsDashboard({ token }: { token: string }) {
  const [tab, setTab] = useState<'banners' | 'pages'>('banners');
  const [banners, setBanners] = useState<CmsBannerRecord[]>([]);
  const [pages, setPages] = useState<CmsPageRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [bTitle, setBTitle] = useState('');
  const [bImage, setBImage] = useState('');
  const [bLink, setBLink] = useState('');

  const [pSlug, setPSlug] = useState('');
  const [pTitle, setPTitle] = useState('');
  const [pContent, setPContent] = useState('');

  async function load() {
    try {
      const [b, p] = await Promise.all([listCmsBanners(token), listCmsPages(token)]);
      setBanners(b);
      setPages(p);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    load();
  }, [token]);

  async function handleAddBanner(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = await createCmsBanner(token, { title: bTitle, imageUrl: bImage, linkUrl: bLink || null });
      setBanners((prev) => [created, ...prev]);
      setBTitle('');
      setBImage('');
      setBLink('');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleAddPage(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = await createCmsPage(token, { slug: pSlug, title: pTitle, content: pContent });
      setPages((prev) => [created, ...prev]);
      setPSlug('');
      setPTitle('');
      setPContent('');
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <FileText size={18} />
          <h2 style={{ margin: 0, fontSize: 18 }}>CMS Management</h2>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={() => setTab('banners')} style={{ padding: '6px 14px', borderRadius: 999, border: '1px solid var(--border)', background: tab === 'banners' ? 'var(--accent)' : '#fff', color: tab === 'banners' ? '#fff' : 'var(--ink)', fontWeight: 600, fontSize: 13 }}>
            Banners ({banners.length})
          </button>
          <button type="button" onClick={() => setTab('pages')} style={{ padding: '6px 14px', borderRadius: 999, border: '1px solid var(--border)', background: tab === 'pages' ? 'var(--accent)' : '#fff', color: tab === 'pages' ? '#fff' : 'var(--ink)', fontWeight: 600, fontSize: 13 }}>
            Pages ({pages.length})
          </button>
        </div>
      </div>

      {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '10px 14px', borderRadius: 8, fontSize: 13 }}>{error}</div>}

      {tab === 'banners' ? (
        <>
          <form onSubmit={handleAddBanner} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 16, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            <input required value={bTitle} onChange={(e) => setBTitle(e.target.value)} placeholder="Banner Title *" style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }} />
            <input required value={bImage} onChange={(e) => setBImage(e.target.value)} placeholder="Image URL *" style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }} />
            <input value={bLink} onChange={(e) => setBLink(e.target.value)} placeholder="Link URL (optional)" style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }} />
            <button type="submit" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 14px', borderRadius: 6, border: 'none', background: 'var(--accent)', color: '#fff', fontWeight: 600 }}>
              <Plus size={14} /> Add Banner
            </button>
          </form>
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--muted)' }}>
                  <th style={{ padding: '12px 16px' }}>Title</th>
                  <th style={{ padding: '12px 16px' }}>Image URL</th>
                  <th style={{ padding: '12px 16px' }}>Status</th>
                  <th style={{ padding: '12px 16px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {banners.map((b) => (
                  <tr key={b.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>{b.title}</td>
                    <td style={{ padding: '12px 16px', color: 'var(--muted)', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.imageUrl}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <button type="button" onClick={async () => { const u = await updateCmsBanner(token, b.id, { isActive: !b.isActive }); setBanners((p) => p.map((x) => (x.id === b.id ? u : x))); }} style={{ padding: '4px 10px', borderRadius: 999, border: 'none', background: b.isActive ? '#dcfce7' : '#f3f4f6', color: b.isActive ? '#166534' : '#4b5563', fontWeight: 600, fontSize: 12 }}>
                        {b.isActive ? 'Active' : 'Hidden'}
                      </button>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <button type="button" onClick={async () => { await deleteCmsBanner(token, b.id); setBanners((p) => p.filter((x) => x.id !== b.id)); }} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <form onSubmit={handleAddPage} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 16, display: 'grid', gap: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <input required value={pSlug} onChange={(e) => setPSlug(e.target.value)} placeholder="Slug (e.g. privacy-policy)" style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }} />
              <input required value={pTitle} onChange={(e) => setPTitle(e.target.value)} placeholder="Page Title (e.g. Privacy Policy)" style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }} />
            </div>
            <textarea required rows={3} value={pContent} onChange={(e) => setPContent(e.target.value)} placeholder="Page content..." style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }} />
            <button type="submit" style={{ justifySelf: 'start', padding: '8px 16px', borderRadius: 6, border: 'none', background: 'var(--accent)', color: '#fff', fontWeight: 600 }}>Create Page</button>
          </form>
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--muted)' }}>
                  <th style={{ padding: '12px 16px' }}>Slug</th>
                  <th style={{ padding: '12px 16px' }}>Title</th>
                  <th style={{ padding: '12px 16px' }}>URL</th>
                  <th style={{ padding: '12px 16px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {pages.map((p) => (
                  <tr key={p.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>{p.slug}</td>
                    <td style={{ padding: '12px 16px' }}>{p.title}</td>
                    <td style={{ padding: '12px 16px', color: 'var(--muted)' }}>/page?slug={p.slug}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <button type="button" onClick={async () => { await deleteCmsPage(token, p.id); setPages((prev) => prev.filter((x) => x.id !== p.id)); }} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
