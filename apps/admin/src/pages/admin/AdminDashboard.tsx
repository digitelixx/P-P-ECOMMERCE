import { FormEvent, useEffect, useState } from 'react';
import { FolderTree, Layers, Package, Pencil, Plus, Search, Tag, Trash2, X } from 'lucide-react';
import {
  AttributeRecord,
  BrandRecord,
  CatalogueItem,
  ModuleSettings,
  createCatalogue,
  deleteCatalogue,
  listAttributes,
  listBrands,
  listCatalogue,
  updateCatalogue,
} from '../../lib/api';

type TabKey = 'products' | 'super-categories' | 'categories' | 'series' | 'variants';

export function AdminDashboard({
  token,
  settings,
}: {
  token: string;
  settings: ModuleSettings;
}) {
  const availableTabs: { key: TabKey; label: string; icon: typeof Package }[] = [
    { key: 'products', label: 'Products', icon: Package },
    ...(settings.superCategoryEnabled
      ? [{ key: 'super-categories' as const, label: 'Super Categories', icon: Layers }]
      : []),
    ...(settings.categoryEnabled
      ? [{ key: 'categories' as const, label: 'Categories', icon: FolderTree }]
      : []),
    ...(settings.seriesEnabled
      ? [{ key: 'series' as const, label: 'Series', icon: Tag }]
      : []),
    ...(settings.variantEnabled
      ? [{ key: 'variants' as const, label: 'Variants', icon: Tag }]
      : []),
  ];

  const [activeTab, setActiveTab] = useState<TabKey>('products');
  const [items, setItems] = useState<CatalogueItem[]>([]);
  const [superCategories, setSuperCategories] = useState<CatalogueItem[]>([]);
  const [categories, setCategories] = useState<CatalogueItem[]>([]);
  const [seriesList, setSeriesList] = useState<CatalogueItem[]>([]);
  const [products, setProducts] = useState<CatalogueItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategoryId, setFilterCategoryId] = useState('');
  const [filterSeriesId, setFilterSeriesId] = useState('');
  const [filterProductId, setFilterProductId] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 25;
  const [showFormModal, setShowFormModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CatalogueItem | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [specsList, setSpecsList] = useState<{ key: string; value: string }[]>([]);
  const [imageUrl, setImageUrl] = useState('');
  const [imagesList, setImagesList] = useState<string[]>([]);
  const [priceRupees, setPriceRupees] = useState('');
  const [compareAtRupees, setCompareAtRupees] = useState('');
  const [sku, setSku] = useState('');
  const [options, setOptions] = useState<{ key: string; value: string }[]>([]);
  const [stock, setStock] = useState('');
  const [productType, setProductType] = useState('PHYSICAL');
  const [productMode, setProductMode] = useState('SIMPLE');
  const [brandId, setBrandId] = useState('');
  const [brands, setBrands] = useState<BrandRecord[]>([]);
  const [attributes, setAttributes] = useState<AttributeRecord[]>([]);
  const [productAttrValues, setProductAttrValues] = useState<Record<string, string>>({});
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [selectedSeriesIds, setSelectedSeriesIds] = useState<string[]>([]);
  const [isReturnable, setIsReturnable] = useState(true);
  const [returnWindowDays, setReturnWindowDays] = useState('7');
  const [sortOrder, setSortOrder] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [superCategoryId, setSuperCategoryId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [seriesId, setSeriesId] = useState('');
  const [productId, setProductId] = useState('');

  async function loadTab(tab: TabKey) {
    setLoading(true);
    setError(null);
    try {
      const data = await listCatalogue(token, tab);
      setItems(data);

      if (tab === 'categories' && settings.superCategoryEnabled) {
        setSuperCategories(await listCatalogue(token, 'super-categories'));
      }
      if (tab === 'series' && settings.categoryEnabled) {
        setCategories(await listCatalogue(token, 'categories'));
      }
      if (tab === 'products') {
        if (settings.categoryEnabled) setCategories(await listCatalogue(token, 'categories'));
        if (settings.seriesEnabled) setSeriesList(await listCatalogue(token, 'series'));
      }
      if (tab === 'variants') {
        const prods = await listCatalogue(token, 'products');
        setProducts(prods);
        if (prods.length > 0 && !productId) setProductId(prods[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load items');
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setShowFormModal(false);
    setEditingId(null);
    setName('');
    setDescription('');
    setSpecsList([]);
    setImageUrl('');
    setImagesList([]);
    setPriceRupees('');
    setCompareAtRupees('');
    setSku('');
    setOptions([]);
    setStock('');
    setProductType('PHYSICAL');
    setProductMode('SIMPLE');
    setBrandId('');
    setSelectedCategoryIds([]);
    setSelectedSeriesIds([]);
    setProductAttrValues({});
    setIsReturnable(true);
    setReturnWindowDays('7');
    setSortOrder('');
    setIsActive(true);
  }

  useEffect(() => {
    listBrands(token).then(setBrands).catch(() => {});
    listAttributes(token).then(setAttributes).catch(() => {});
  }, [token]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 3000);
    return () => clearTimeout(t);
  }, [error]);

  useEffect(() => {
    resetForm();
    setSearchQuery('');
    setFilterCategoryId('');
    setFilterSeriesId('');
    setFilterProductId('');
    setPage(1);
    loadTab(activeTab);
  }, [activeTab]);

  function startEdit(item: CatalogueItem) {
    setShowFormModal(true);
    setEditingId(item.id);
    setName(item.name);
    setDescription(item.description || '');
    if (item.specs) {
      try {
        const parsed = JSON.parse(item.specs) as Record<string, string>;
        setSpecsList(Object.entries(parsed).map(([key, value]) => ({ key, value })));
      } catch {
        setSpecsList([]);
      }
    } else {
      setSpecsList([]);
    }
    setImageUrl(item.imageUrl || '');
    if (item.images) {
      try {
        const parsed = JSON.parse(item.images) as string[];
        setImagesList(Array.isArray(parsed) ? parsed : []);
      } catch {
        setImagesList(item.imageUrl ? [item.imageUrl] : []);
      }
    } else {
      setImagesList(item.imageUrl ? [item.imageUrl] : []);
    }
    setPriceRupees(typeof item.pricePaise === 'number' ? String(item.pricePaise / 100) : '');
    setCompareAtRupees(
      typeof item.compareAtPricePaise === 'number' ? String(item.compareAtPricePaise / 100) : '',
    );
    setSku(item.sku || '');
    if (item.attributes) {
      try {
        const parsed = JSON.parse(item.attributes) as Record<string, string>;
        setOptions(Object.entries(parsed).map(([key, value]) => ({ key, value })));
      } catch {
        setOptions([]);
      }
    } else {
      setOptions([]);
    }
    setStock(typeof item.stock === 'number' ? String(item.stock) : '0');
    setIsReturnable(item.isReturnable ?? true);
    setReturnWindowDays(typeof item.returnWindowDays === 'number' ? String(item.returnWindowDays) : '7');
    setSortOrder(typeof item.sortOrder === 'number' ? String(item.sortOrder) : '0');
    setIsActive(item.isActive ?? true);
    setSuperCategoryId(item.superCategoryId || '');
    setCategoryId(item.categoryId || '');
    setSeriesId(item.seriesId || '');
    if (activeTab === 'products') {
      const anyItem = item as CatalogueItem & { productType?: string; productMode?: string; brandId?: string | null };
      setProductType(anyItem.productType || 'PHYSICAL');
      setProductMode(anyItem.productMode || 'SIMPLE');
      setBrandId(anyItem.brandId || '');
      const headers = { Authorization: `Bearer ${token}` };
      if (settings.categoryEnabled) {
        fetch(`/api/catalogue/products/${item.id}/categories`, { headers })
          .then((r) => (r.ok ? r.json() : []))
          .then((rows: { categoryId: string }[]) => setSelectedCategoryIds(rows.map((x) => x.categoryId)))
          .catch(() => setSelectedCategoryIds([]));
      }
      if (settings.seriesEnabled) {
        fetch(`/api/catalogue/products/${item.id}/series`, { headers })
          .then((r) => (r.ok ? r.json() : []))
          .then((rows: { seriesId: string }[]) => setSelectedSeriesIds(rows.map((x) => x.seriesId)))
          .catch(() => setSelectedSeriesIds([]));
      }
      fetch(`/api/catalogue/products/${item.id}/attributes`, { headers })
        .then((r) => (r.ok ? r.json() : []))
        .then((rows: { attributeId: string; valueText: string | null }[]) => {
          const map: Record<string, string> = {};
          for (const row of rows) {
            if (row.valueText !== null) map[row.attributeId] = row.valueText;
          }
          setProductAttrValues(map);
        })
        .catch(() => setProductAttrValues({}));
    }
    setProductId(item.productId || '');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        name,
        isActive,
        ...(imageUrl.trim() ? { imageUrl: imageUrl.trim() } : { imageUrl: null }),
      };

      if (activeTab === 'super-categories' || activeTab === 'categories' || activeTab === 'series') {
        payload.sortOrder = Number(sortOrder || 0);
      }
      if (activeTab === 'categories') {
        payload.superCategoryId = superCategoryId || null;
      }
      if (activeTab === 'series') {
        payload.categoryId = categoryId || null;
      }
      if (activeTab === 'products') {
        payload.description = description.trim() || null;
        const specsObj: Record<string, string> = {};
        for (const s of specsList) {
          if (s.key.trim() && s.value.trim()) specsObj[s.key.trim()] = s.value.trim();
        }
        payload.specs = Object.keys(specsObj).length > 0 ? JSON.stringify(specsObj) : null;
        payload.imageUrl = imagesList[0] || null;
        payload.images = imagesList.length > 0 ? JSON.stringify(imagesList) : null;
        payload.pricePaise = Math.round(Number(priceRupees || 0) * 100);
        payload.compareAtPricePaise = compareAtRupees ? Math.round(Number(compareAtRupees) * 100) : null;
        payload.sku = sku.trim() || null;
        payload.stock = Number(stock || 0);
        payload.isReturnable = isReturnable;
        payload.returnWindowDays = Number(returnWindowDays || 7);
        payload.categoryId = categoryId || null;
        payload.seriesId = seriesId || null;
        payload.productType = productType;
        payload.productMode = productMode;
        payload.brandId = brandId || null;
      }
      if (activeTab === 'variants') {
        payload.productId = productId;
        payload.sku = sku;
        const attrs: Record<string, string> = {};
        for (const opt of options) {
          if (opt.key.trim() && opt.value.trim()) {
            attrs[opt.key.trim()] = opt.value.trim();
          }
        }
        payload.attributes = Object.keys(attrs).length > 0 ? JSON.stringify(attrs) : null;
        payload.pricePaise = Math.round(Number(priceRupees || 0) * 100);
        payload.compareAtPricePaise = compareAtRupees ? Math.round(Number(compareAtRupees) * 100) : null;
        payload.stock = Number(stock || 0);
      }

      let savedId = editingId;
      if (editingId) {
        await updateCatalogue(token, activeTab, editingId, payload);
      } else {
        const created = await createCatalogue(token, activeTab, payload);
        savedId = (created as { id?: string })?.id ?? null;
      }

      if (activeTab === 'products' && savedId) {
        if (settings.categoryEnabled && selectedCategoryIds.length > 0) {
          await fetch(`/api/catalogue/products/${savedId}/categories`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ categoryIds: selectedCategoryIds }),
          });
        }
        if (settings.seriesEnabled && selectedSeriesIds.length > 0) {
          await fetch(`/api/catalogue/products/${savedId}/series`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ seriesIds: selectedSeriesIds }),
          });
        }
        const attrEntries = Object.entries(productAttrValues)
          .filter(([, val]) => val.trim() !== '')
          .map(([attributeId, valueText]) => ({ attributeId, valueText }));
        if (attrEntries.length > 0) {
          await fetch(`/api/catalogue/products/${savedId}/attributes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ values: attrEntries }),
          });
        }
      }
      resetForm();
      await loadTab(activeTab);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save item');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setError(null);
    try {
      await deleteCatalogue(token, activeTab, deleteTarget.id);
      setDeleteTarget(null);
      await loadTab(activeTab);
    } catch (err) {
      setDeleteTarget(null);
      setError(err instanceof Error ? err.message : 'Failed to delete item');
    }
  }

  async function toggleActive(item: CatalogueItem) {
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        name: item.name,
        isActive: item.isActive === false,
      };
      if (activeTab === 'products') {
        payload.pricePaise = item.pricePaise ?? 0;
      }
      if (activeTab === 'variants') {
        payload.productId = item.productId;
        payload.sku = item.sku;
        payload.pricePaise = item.pricePaise ?? 0;
        payload.stock = item.stock ?? 0;
      }
      await updateCatalogue(token, activeTab, item.id, payload);
      await loadTab(activeTab);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    }
  }

  const activeLabel = availableTabs.find((t) => t.key === activeTab)?.label ?? 'Catalogue';
  const filteredItems = items.filter((item) => {
    if (activeTab === 'products') {
      if (filterCategoryId && item.categoryId !== filterCategoryId) return false;
      if (filterSeriesId && item.seriesId !== filterSeriesId) return false;
    }
    if (activeTab === 'variants' && filterProductId && item.productId !== filterProductId) {
      return false;
    }
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return item.name.toLowerCase().includes(q) || (item.sku || '').toLowerCase().includes(q);
  });
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedItems = filteredItems.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid var(--border)', paddingBottom: 10, flexWrap: 'wrap' }}>
        {availableTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 14px',
                borderRadius: 6,
                border: 'none',
                background: active ? '#eff6ff' : 'transparent',
                color: active ? 'var(--accent)' : 'var(--muted)',
                fontWeight: active ? 600 : 500,
                fontSize: 14,
              }}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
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
                placeholder={`Search ${activeLabel.toLowerCase()}...`}
                style={{
                  padding: '7px 10px 7px 30px',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  fontSize: 13,
                  minWidth: 220,
                  background: '#f8fafc',
                }}
              />
            </div>

            {activeTab === 'products' && settings.categoryEnabled && (
              <select
                value={filterCategoryId}
                onChange={(e) => {
                  setFilterCategoryId(e.target.value);
                  setPage(1);
                }}
                style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6, fontSize: 13, background: '#f8fafc' }}
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}

            {activeTab === 'products' && settings.seriesEnabled && (
              <select
                value={filterSeriesId}
                onChange={(e) => {
                  setFilterSeriesId(e.target.value);
                  setPage(1);
                }}
                style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6, fontSize: 13, background: '#f8fafc' }}
              >
                <option value="">All Series</option>
                {seriesList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}

            {activeTab === 'variants' && (
              <select
                value={filterProductId}
                onChange={(e) => {
                  setFilterProductId(e.target.value);
                  setPage(1);
                }}
                style={{ padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 6, fontSize: 13, background: '#f8fafc' }}
              >
                <option value="">All Products</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowFormModal(true);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              background: 'var(--accent)',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            <Plus size={15} />
            <span>Add {activeLabel.replace(/s$/, '')}</span>
          </button>
        </div>

        {error && <div style={{ color: 'var(--danger)', fontSize: 13, padding: '10px 18px' }}>{error}</div>}
        {loading && <div style={{ fontSize: 14, padding: '10px 18px' }}>Loading...</div>}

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
                  letterSpacing: '0.04em',
                }}
              >
                {activeTab !== 'variants' && <th style={{ padding: '12px 18px' }}>Name</th>}
                {activeTab === 'variants' && <th style={{ padding: '12px 18px' }}>Variant</th>}
                {activeTab === 'categories' && settings.superCategoryEnabled && (
                  <th style={{ padding: '12px 18px' }}>Super Category</th>
                )}
                {(activeTab === 'series' || activeTab === 'products') && settings.categoryEnabled && (
                  <th style={{ padding: '12px 18px' }}>Category</th>
                )}
                {activeTab === 'products' && settings.seriesEnabled && (
                  <th style={{ padding: '12px 18px' }}>Series</th>
                )}
                {activeTab === 'variants' && <th style={{ padding: '12px 18px' }}>Options</th>}

            {(activeTab === 'products' || activeTab === 'variants') && (
                  <>
                    <th style={{ padding: '12px 18px' }}>SKU</th>
                    <th style={{ padding: '12px 18px' }}>Price</th>
                    <th style={{ padding: '12px 18px' }}>Stock</th>
                  </>
                )}
                <th style={{ padding: '12px 18px' }}>Status</th>
                <th style={{ padding: '12px 18px', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {pagedItems.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: 24, color: 'var(--muted)', textAlign: 'center' }}>
                    No items found.
                  </td>
                </tr>
              ) : activeTab === 'variants' ? (
                Object.entries(
                  pagedItems.reduce<Record<string, CatalogueItem[]>>((acc, item) => {
                    const groupName = item.product?.name || 'Unassigned Product';
                    if (!acc[groupName]) acc[groupName] = [];
                    acc[groupName].push(item);
                    return acc;
                  }, {}),
                ).map(([productName, groupItems]) => (
                  <>
                    <tr key={`group-${productName}`} style={{ background: '#f8fafc', borderBottom: '1px solid var(--border)' }}>
                      <td colSpan={7} style={{ padding: '10px 18px', fontWeight: 700, fontSize: 13, color: 'var(--ink)' }}>
                        <span>{productName}</span>
                        <span
                          style={{
                            marginLeft: 8,
                            fontSize: 11,
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: '#eff6ff',
                            color: 'var(--accent)',
                          }}
                        >
                          {groupItems.length} {groupItems.length === 1 ? 'variant' : 'variants'}
                        </span>
                      </td>
                    </tr>
                    {groupItems.map((item) => {
                      let entries: [string, string][] = [];
                      if (item.attributes) {
                        try {
                          entries = Object.entries(JSON.parse(item.attributes) as Record<string, string>);
                        } catch { /* ignore */ }
                      }
                      return (
                        <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '12px 18px 12px 28px', fontWeight: 500 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              {item.imageUrl && (
                                <img
                                  src={item.imageUrl}
                                  alt={item.name}
                                  style={{ width: 32, height: 32, objectFit: 'cover', borderRadius: 6 }}
                                />
                              )}
                              <span>{item.name}</span>
                            </div>
                          </td>
                          <td style={{ padding: '12px 18px' }}>
                            {entries.length === 0 ? (
                              <span style={{ color: 'var(--muted)' }}>—</span>
                            ) : (
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                {entries.map(([k, v]) => (
                                  <span
                                    key={k}
                                    style={{
                                      fontSize: 12,
                                      padding: '2px 8px',
                                      borderRadius: 6,
                                      background: '#f1f5f9',
                                      color: 'var(--ink)',
                                    }}
                                  >
                                    {k}: <strong>{v}</strong>
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td style={{ padding: '12px 18px', color: 'var(--muted)' }}>{item.sku || '—'}</td>
                          <td style={{ padding: '12px 18px', fontWeight: 500 }}>
                            ₹{((item.pricePaise ?? 0) / 100).toFixed(2)}
                          </td>
                          <td style={{ padding: '12px 18px' }}>{item.stock ?? 0}</td>
                          <td style={{ padding: '12px 18px' }}>
                            <button
                              type="button"
                              onClick={() => toggleActive(item)}
                              title="Click to toggle Active / Draft"
                              style={{
                                fontSize: 12,
                                padding: '3px 10px',
                                borderRadius: 999,
                                border: 'none',
                                background: item.isActive === false ? '#f3f4f6' : '#dcfce7',
                                color: item.isActive === false ? 'var(--muted)' : '#166534',
                                fontWeight: 600,
                              }}
                            >
                              {item.isActive === false ? 'Draft' : 'Active'}
                            </button>
                          </td>
                          <td style={{ padding: '12px 18px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              title="Edit"
                              style={{ background: 'none', border: 'none', color: 'var(--accent)', padding: 4, marginRight: 6 }}
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              title="Delete"
                              style={{ background: 'none', border: 'none', color: 'var(--danger)', padding: 4 }}
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </>
                ))
              ) : (
                pagedItems.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '12px 18px', fontWeight: 500 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {item.imageUrl && (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            style={{ width: 32, height: 32, objectFit: 'cover', borderRadius: 6 }}
                          />
                        )}
                        <span>{item.name}</span>
                      </div>
                    </td>
                    {activeTab === 'categories' && settings.superCategoryEnabled && (
                      <td style={{ padding: '12px 18px', color: 'var(--muted)' }}>
                        {item.superCategory?.name || '—'}
                      </td>
                    )}
                    {(activeTab === 'series' || activeTab === 'products') && settings.categoryEnabled && (
                      <td style={{ padding: '12px 18px', color: 'var(--muted)' }}>
                        {item.category?.name || '—'}
                      </td>
                    )}
                    {activeTab === 'products' && settings.seriesEnabled && (
                      <td style={{ padding: '12px 18px', color: 'var(--muted)' }}>
                        {item.series?.name || '—'}
                      </td>
                    )}
            {activeTab === 'products' && (
                      <>
                        <td style={{ padding: '12px 18px', color: 'var(--muted)' }}>{item.sku || '—'}</td>
                        <td style={{ padding: '12px 18px', fontWeight: 500 }}>
                          ₹{((item.pricePaise ?? 0) / 100).toFixed(2)}
                        </td>
                        <td style={{ padding: '12px 18px' }}>{item.stock ?? 0}</td>
                      </>
                    )}
                    <td style={{ padding: '12px 18px' }}>
                      <button
                        type="button"
                        onClick={() => toggleActive(item)}
                        title="Click to toggle Active / Draft"
                        style={{
                          fontSize: 12,
                          padding: '3px 10px',
                          borderRadius: 999,
                          border: 'none',
                          background: item.isActive === false ? '#f3f4f6' : '#dcfce7',
                          color: item.isActive === false ? 'var(--muted)' : '#166534',
                          fontWeight: 600,
                        }}
                      >
                        {item.isActive === false ? 'Draft' : 'Active'}
                      </button>
                    </td>
                    <td style={{ padding: '12px 18px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        title="Edit"
                        style={{ background: 'none', border: 'none', color: 'var(--accent)', padding: 4, marginRight: 6 }}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        title="Delete"
                        style={{ background: 'none', border: 'none', color: 'var(--danger)', padding: 4 }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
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
              Page {currentPage} of {totalPages} ({filteredItems.length} items)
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

      {showFormModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(17, 24, 39, 0.4)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            zIndex: 50,
          }}
        >
          <form
            onSubmit={handleSubmit}
            style={{
              background: 'var(--surface)',
              borderRadius: 'var(--radius)',
              width: '100%',
              maxWidth: 520,
              maxHeight: '85vh',
              overflowY: 'auto',
              padding: 22,
              display: 'grid',
              gap: 12,
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h4 style={{ margin: 0, fontSize: 16 }}>
                {editingId ? `Edit ${activeLabel.replace(/s$/, '')}` : `Add ${activeLabel.replace(/s$/, '')}`}
              </h4>
              <button type="button" onClick={resetForm} style={{ background: 'none', border: 'none', padding: 4 }}>
                <X size={18} />
              </button>
            </div>

            {activeTab === 'categories' && settings.superCategoryEnabled && (
              <select
                value={superCategoryId}
                onChange={(e) => setSuperCategoryId(e.target.value)}
                style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
              >
                <option value="">No Super Category</option>
                {superCategories.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.name}
                  </option>
                ))}
              </select>
            )}

            {(activeTab === 'series' || activeTab === 'products') && settings.categoryEnabled && (
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
              >
                <option value="">No Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}

            {activeTab === 'products' && settings.seriesEnabled && (
              <select
                value={seriesId}
                onChange={(e) => setSeriesId(e.target.value)}
                style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
              >
                <option value="">No Series</option>
                {seriesList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}

            {activeTab === 'variants' && (
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                required
                style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
              >
                {products.length === 0 && <option value="">Create a Product first</option>}
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}

            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name *"
              style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
            />

            {activeTab === 'products' && (
              <>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Description (optional)"
                  style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
                />
                <div style={{ display: 'grid', gap: 8 }}>
                  {specsList.map((spec, idx) => (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, alignItems: 'center' }}>
                      <input
                        type="text"
                        value={spec.key}
                        onChange={(e) =>
                          setSpecsList((prev) => prev.map((s, i) => (i === idx ? { ...s, key: e.target.value } : s)))
                        }
                        placeholder="Spec (e.g. Material, Warranty)"
                        style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
                      />
                      <input
                        type="text"
                        value={spec.value}
                        onChange={(e) =>
                          setSpecsList((prev) => prev.map((s, i) => (i === idx ? { ...s, value: e.target.value } : s)))
                        }
                        placeholder="Value (e.g. Cotton, 1 Year)"
                        style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
                      />
                      <button
                        type="button"
                        onClick={() => setSpecsList((prev) => prev.filter((_, i) => i !== idx))}
                        title="Remove spec"
                        style={{ background: 'none', border: 'none', color: 'var(--danger)', padding: 4 }}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setSpecsList((prev) => [...prev, { key: '', value: '' }])}
                    style={{
                      justifySelf: 'start',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 10px',
                      background: '#f8fafc',
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                      fontSize: 13,
                      fontWeight: 500,
                    }}
                  >
                    <Plus size={14} />
                    <span>Add Spec</span>
                  </button>
                </div>
              </>
            )}

            {activeTab === 'variants' && (() => {
              let templates: { name: string; type?: 'dropdown' | 'radio' | 'checkbox' | 'text'; values: string[] }[] = [];
              if (settings.variantTemplates) {
                try {
                  templates = JSON.parse(settings.variantTemplates);
                } catch { /* ignore */ }
              }
              return (
                <div style={{ display: 'grid', gap: 8 }}>
                  {options.map((opt, idx) => {
                    const matchedTpl = templates.find((t) => t.name === opt.key);
                    const tplType = matchedTpl?.type || 'dropdown';
                    return (
                      <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr auto', gap: 8, alignItems: 'center' }}>
                        {templates.length > 0 ? (
                          <select
                            value={matchedTpl ? opt.key : '__custom__'}
                            onChange={(e) => {
                              const val = e.target.value;
                              setOptions((prev) =>
                                prev.map((o, i) =>
                                  i === idx ? { key: val === '__custom__' ? '' : val, value: '' } : o,
                                ),
                              );
                            }}
                            style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
                          >
                            <option value="__custom__">Custom Option...</option>
                            {templates.map((t) => (
                              <option key={t.name} value={t.name}>
                                {t.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={opt.key}
                            onChange={(e) =>
                              setOptions((prev) => prev.map((o, i) => (i === idx ? { ...o, key: e.target.value } : o)))
                            }
                            placeholder="Option (e.g. Weight, Color)"
                            style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
                          />
                        )}

                        {matchedTpl && tplType === 'radio' ? (
                          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 13 }}>
                            {matchedTpl.values.map((v) => (
                              <label key={v} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                                <input
                                  type="radio"
                                  name={`opt-${idx}`}
                                  checked={opt.value === v}
                                  onChange={() =>
                                    setOptions((prev) => prev.map((o, i) => (i === idx ? { ...o, value: v } : o)))
                                  }
                                />
                                <span>{v}</span>
                              </label>
                            ))}
                          </div>
                        ) : matchedTpl && tplType === 'checkbox' ? (
                          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 13 }}>
                            {matchedTpl.values.map((v) => {
                              const selected = opt.value.split(',').map((s) => s.trim()).filter(Boolean);
                              const checked = selected.includes(v);
                              return (
                                <label key={v} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => {
                                      const next = checked ? selected.filter((s) => s !== v) : [...selected, v];
                                      setOptions((prev) =>
                                        prev.map((o, i) => (i === idx ? { ...o, value: next.join(', ') } : o)),
                                      );
                                    }}
                                  />
                                  <span>{v}</span>
                                </label>
                              );
                            })}
                          </div>
                        ) : matchedTpl && tplType === 'dropdown' ? (
                          <select
                            value={matchedTpl.values.includes(opt.value) ? opt.value : '__custom_val__'}
                            onChange={(e) => {
                              const val = e.target.value;
                              setOptions((prev) =>
                                prev.map((o, i) =>
                                  i === idx ? { ...o, value: val === '__custom_val__' ? '' : val } : o,
                                ),
                              );
                            }}
                            style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
                          >
                            <option value="">Select {matchedTpl.name}</option>
                            {matchedTpl.values.map((v) => (
                              <option key={v} value={v}>
                                {v}
                              </option>
                            ))}
                            <option value="__custom_val__">Custom...</option>
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={opt.value}
                            onChange={(e) =>
                              setOptions((prev) => prev.map((o, i) => (i === idx ? { ...o, value: e.target.value } : o)))
                            }
                            placeholder="Value (e.g. 500g, Red)"
                            style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
                          />
                        )}

                        <button
                          type="button"
                          onClick={() => setOptions((prev) => prev.filter((_, i) => i !== idx))}
                          title="Remove option"
                          style={{ background: 'none', border: 'none', color: 'var(--danger)', padding: 4 }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() =>
                      setOptions((prev) => [
                        ...prev,
                        templates.length > 0
                          ? { key: templates[0].name, value: templates[0].values[0] || '' }
                          : { key: '', value: '' },
                      ])
                    }
                    style={{
                      justifySelf: 'start',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 10px',
                      background: '#f8fafc',
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                      fontSize: 13,
                      fontWeight: 500,
                    }}
                  >
                    <Plus size={14} />
                    <span>Add Option</span>
                  </button>
                </div>
              );
            })()}

            {(activeTab === 'products' || activeTab === 'variants') && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <input
                  type="text"
                  required={activeTab === 'variants'}
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder={activeTab === 'variants' ? 'SKU *' : 'SKU (optional)'}
                  style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
                />
                <input
                  type="number"
                  min="0"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  placeholder="Stock (e.g. 10)"
                  style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
                />
                {activeTab === 'products' && (
                  <div style={{ gridColumn: '1 / -1', display: 'grid', gap: 10 }}>
                {attributes.length > 0 && (
                  <div style={{ display: 'grid', gap: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>Product Attributes</span>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {attributes.map((attr) => (
                        <input
                          key={attr.id}
                          type="text"
                          value={productAttrValues[attr.id] ?? ''}
                          onChange={(e) => setProductAttrValues((prev) => ({ ...prev, [attr.id]: e.target.value }))}
                          placeholder={`${attr.name} (${attr.type})`}
                          style={{ padding: '6px 10px', border: '1px solid var(--border)', borderRadius: 6, fontSize: 12 }}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {activeTab === 'products' && (
                  <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                    <input
                      type="checkbox"
                      checked={isReturnable}
                      onChange={(e) => setIsReturnable(e.target.checked)}
                    />
                    Returnable
                  </label>
                  {isReturnable && (
                    <input
                      type="number"
                      min="1"
                      max="90"
                      value={returnWindowDays}
                      onChange={(e) => setReturnWindowDays(e.target.value)}
                      placeholder="Return window (days)"
                      style={{ padding: '6px 10px', border: '1px solid var(--border)', borderRadius: 6, width: 170, fontSize: 13 }}
                    />
                  )}
                  </div>
                )}
                </div>
                )}
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={priceRupees}
                  onChange={(e) => setPriceRupees(e.target.value)}
                  placeholder="Price (INR) *"
                  style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={compareAtRupees}
                  onChange={(e) => setCompareAtRupees(e.target.value)}
                  placeholder="MRP (optional)"
                  style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
                />
              </div>
            )}

            {(activeTab === 'super-categories' || activeTab === 'categories' || activeTab === 'series') && (
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                placeholder="Sort Order (e.g. 1)"
                style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
              />
            )}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '7px 10px',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  fontSize: 13,
                  cursor: 'pointer',
                  background: '#f8fafc',
                }}
              >
                <span>
                  {activeTab === 'products'
                    ? `Select Images (${imagesList.length})`
                    : imageUrl
                      ? 'Change Image'
                      : 'Select Image'}
                </span>
                <input
                  type="file"
                  multiple={activeTab === 'products'}
                  accept="image/png,image/jpeg,image/webp"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length === 0) return;
                    for (const file of files) {
                      if (file.size > 1024 * 1024) {
                        setError('Each image must be under 1 MB');
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          if (activeTab === 'products') {
                            setImagesList((prev) => [...prev, reader.result as string]);
                          } else {
                            setImageUrl(reader.result);
                          }
                        }
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
                {activeTab !== 'products' && imageUrl && (
                  <img
                    src={imageUrl}
                    alt="Preview"
                    style={{ width: 24, height: 24, objectFit: 'cover', borderRadius: 4 }}
                  />
                )}
              </label>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                <span>Active</span>
              </label>
            </div>

            {activeTab === 'products' && imagesList.length > 0 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {imagesList.map((img, idx) => (
                  <div key={idx} style={{ position: 'relative' }}>
                    <img
                      src={img}
                      alt={`Product ${idx + 1}`}
                      style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)' }}
                    />
                    <button
                      type="button"
                      onClick={() => setImagesList((prev) => prev.filter((_, i) => i !== idx))}
                      title="Remove image"
                      style={{
                        position: 'absolute',
                        top: -6,
                        right: -6,
                        width: 18,
                        height: 18,
                        borderRadius: 999,
                        border: 'none',
                        background: 'var(--danger)',
                        color: '#fff',
                        fontSize: 11,
                        display: 'grid',
                        placeItems: 'center',
                        padding: 0,
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
              <button
                type="button"
                onClick={resetForm}
                style={{
                  padding: '8px 14px',
                  background: '#f8fafc',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{
                  padding: '8px 16px',
                  background: 'var(--accent)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  fontWeight: 600,
                }}
              >
                {editingId ? 'Update' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
      {deleteTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(17, 24, 39, 0.4)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            zIndex: 50,
          }}
        >
          <div
            style={{
              background: 'var(--surface)',
              borderRadius: 'var(--radius)',
              width: '100%',
              maxWidth: 420,
              padding: 22,
              display: 'grid',
              gap: 12,
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
            }}
          >
            <h4 style={{ margin: 0, fontSize: 16 }}>Confirm Delete</h4>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>
              Are you sure you want to delete <strong>{deleteTarget.name}</strong>?
              {activeTab === 'products' && ' All variants under this product will also be deleted.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                style={{
                  padding: '8px 14px',
                  background: '#f8fafc',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                style={{
                  padding: '8px 16px',
                  background: 'var(--danger)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  fontWeight: 600,
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
