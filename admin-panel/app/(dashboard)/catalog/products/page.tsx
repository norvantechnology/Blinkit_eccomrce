'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Download, ExternalLink, Plus, Search, Trash2, X } from 'lucide-react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  CatalogThumb,
  ImageUrlOrUploadField,
  StatusPill,
  apiErrorMessage,
  flattenCategoryOptions,
  slugifyText,
} from '@/components/catalog/CatalogUi';
import {
  brandsService,
  categoriesService,
  productsService,
  type AdminBrand,
  type AdminCategory,
  type AdminProduct,
  type PaginationMeta,
} from '@/services/products.service';
import { useAuthStore } from '@/store/authStore';

function stockTotal(p: AdminProduct): number {
  if (p.variants?.length) {
    return p.variants.reduce((acc, v) => acc + Number(v.stock || 0), 0);
  }
  return Number(p.variant?.stock || 0);
}

function priceRangeLabel(p: AdminProduct): string {
  const prices = (p.variants?.length ? p.variants : p.variant ? [p.variant] : []).map((v) =>
    Number(v.sellingPrice),
  );
  if (!prices.length) return '—';
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? `₹${min}` : `₹${min} – ₹${max}`;
}

const STOREFRONT_URL = process.env.NEXT_PUBLIC_STOREFRONT_URL || 'http://localhost:3001';

const BLINKIT_SHELF_TABS = [
  { label: 'All Products', slug: '' },
  { label: 'Snacks & Munchies', slug: 'snacks-munchies' },
  { label: 'Mouth fresheners', slug: 'mouth-fresheners' },
  { label: 'Cold Drinks & Juices', slug: 'cold-drinks-juices' },
  { label: 'Candies & Gums', slug: 'candies-gums' },
];

export default function ProductsPage() {
  const user = useAuthStore((s) => s.user);
  const canManage = Boolean(
    user && (user.role === 'super_admin' || user.permissions.includes('products.manage')),
  );

  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 1,
  });
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [brands, setBrands] = useState<AdminBrand[]>([]);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'in' | 'low' | 'out'>('all');
  const [pageSize, setPageSize] = useState(50);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [dietType, setDietType] = useState<'veg' | 'non_veg' | 'egg'>('veg');
  const [pinToHome, setPinToHome] = useState(true);
  const [sku, setSku] = useState('');
  const [weightOrSize, setWeightOrSize] = useState('');
  const [mrp, setMrp] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [stock, setStock] = useState('25');
  const [imageUrl, setImageUrl] = useState('');
  const [extraImages, setExtraImages] = useState('');
  const [creating, setCreating] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    Promise.all([categoriesService.list(), brandsService.list()])
      .then(([cats, brs]) => {
        setCategories(cats);
        setBrands(brs);
        if (cats[0]) setCategoryId((prev) => prev || cats[0].id);
      })
      .catch(() => undefined);
  }, []);

  const categoryOptions = useMemo(() => flattenCategoryOptions(categories), [categories]);

  const loadProducts = useCallback(() => {
    setLoading(true);
    productsService
      .list({
        q: search.trim() || undefined,
        category: categoryFilter || undefined,
        brand: brandFilter || undefined,
        page,
        limit: pageSize,
      })
      .then((res) => {
        setProducts(res.products);
        setPagination(res.pagination);
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load products')))
      .finally(() => setLoading(false));
  }, [search, categoryFilter, brandFilter, page, pageSize]);

  useEffect(() => {
    const id = window.setTimeout(loadProducts, 150);
    return () => window.clearTimeout(id);
  }, [loadProducts]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const qty = stockTotal(p);
      if (stockFilter === 'in') return qty > 5;
      if (stockFilter === 'low') return qty > 0 && qty <= 5;
      if (stockFilter === 'out') return qty === 0;
      return true;
    });
  }, [products, stockFilter]);

  const flash = (text: string) => {
    setError('');
    setMessage(text);
    window.setTimeout(() => setMessage(''), 2500);
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !categoryId) {
      setError('Product name and category are required');
      return;
    }
    if (!sku.trim() || !weightOrSize.trim() || !mrp || !sellingPrice) {
      setError('Initial SKU, weight/size, MRP and selling price are required');
      return;
    }
    setCreating(true);
    setError('');
    try {
      const galleryList = [
        imageUrl.trim(),
        ...extraImages
          .split(/[\n,]+/)
          .map((s) => s.trim())
          .filter(Boolean),
      ].filter(Boolean);

      const created = await productsService.create({
        name: name.trim(),
        slug: slugifyText(name),
        categoryId,
        brandId: brandId || null,
        dietType,
        shelfPosition: pinToHome ? 0 : null,
        imageUrl: galleryList[0] || undefined,
        images: galleryList.length ? galleryList : undefined,
        variant: {
          sku: sku.trim().toUpperCase(),
          weightOrSize: weightOrSize.trim(),
          mrp: Number(mrp),
          sellingPrice: Number(sellingPrice),
          stock: Number(stock) || 0,
        },
      });
      setShowCreate(false);
      setName('');
      setSku('');
      setWeightOrSize('');
      setMrp('');
      setSellingPrice('');
      setImageUrl('');
      setExtraImages('');
      flash(`Added "${created.name}" — live on storefront now`);
      loadProducts();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not create product'));
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (p: AdminProduct) => {
    if (!canManage) return;
    setBusyId(p.id);
    setError('');
    try {
      await productsService.update(p.id, { isActive: !p.isActive });
      setProducts((prev) => prev.map((r) => (r.id === p.id ? { ...r, isActive: !p.isActive } : r)));
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not update product status'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (p: AdminProduct) => {
    if (!canManage) return;
    if (!window.confirm(`Archive product "${p.name}"?`)) return;
    setBusyId(p.id);
    setError('');
    try {
      await productsService.remove(p.id);
      setProducts((prev) => prev.filter((r) => r.id !== p.id));
      flash('Product deleted');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete product'));
    } finally {
      setBusyId(null);
    }
  };

  const exportCsv = () => {
    const header = ['Name', 'Slug', 'Category', 'Brand', 'Primary SKU', 'Price', 'Stock', 'Active'];
    const lines = filtered.map((p) => [
      `"${p.name.replace(/"/g, '""')}"`,
      p.slug,
      `"${(p.category?.name || '').replace(/"/g, '""')}"`,
      `"${(p.brand?.name || '').replace(/"/g, '""')}"`,
      p.variant?.sku || '',
      p.variant?.sellingPrice ?? '',
      stockTotal(p),
      p.isActive ? 'Yes' : 'No',
    ]);
    const csv = [header.join(','), ...lines.map((l) => l.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `blinkit-products-page-${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PermissionGate
      permission="products.view"
      fallback={<PageHeader title="Products" description="You need products.view permission." />}
    >
      <div className="w-full space-y-5">
        <PageHeader
          title="Catalog & Products"
          description="Blinkit-style product catalog, pricing tiers, SKUs, and active listing status."
        >
          <Button
            type="button"
            variant="outline"
            leftIcon={<Download className="h-4 w-4" />}
            onClick={exportCsv}
          >
            Export CSV
          </Button>
          {canManage ? (
            <Button
              type="button"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setShowCreate((v) => !v)}
            >
              Add Product
            </Button>
          ) : null}
        </PageHeader>

        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}
        {message ? (
          <div className="rounded-xl border border-[#b7ceb9] bg-[#e4f5e8] px-4 py-3 text-sm font-medium text-[#0c831f]">
            {message}
          </div>
        ) : null}

        {showCreate ? (
          <Card padding="md">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--divider)] pb-3">
              <h2 className="text-base font-semibold text-[var(--foreground)]">
                New Product Listing (Quick Add)
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-soft)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleCreate(e)} className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Input
                label="Product Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Amul Taaza Toned Fresh Milk"
                required
              />
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[var(--foreground)]">
                  Category
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                  className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm outline-none focus:border-[var(--primary)]"
                >
                  {categoryOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[var(--foreground)]">
                  Brand (optional)
                </label>
                <select
                  value={brandId}
                  onChange={(e) => setBrandId(e.target.value)}
                  className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm outline-none focus:border-[var(--primary)]"
                >
                  <option value="">No Brand</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[var(--foreground)]">
                  Dietary Type
                </label>
                <select
                  value={dietType}
                  onChange={(e) => setDietType(e.target.value as 'veg' | 'non_veg' | 'egg')}
                  className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm outline-none focus:border-[var(--primary)]"
                >
                  <option value="veg">Veg</option>
                  <option value="non_veg">Non-Veg</option>
                  <option value="egg">Egg</option>
                </select>
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[var(--foreground)]">
                  <input
                    type="checkbox"
                    checked={pinToHome}
                    onChange={(e) => setPinToHome(e.target.checked)}
                    className="h-4 w-4 accent-[#0c831f]"
                  />
                  Pin to Homepage Shelf (shows first on main page)
                </label>
              </div>
              <div />
              <Input
                label="Primary SKU / UPC"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="AMUL-TAAZA-500ML"
                required
              />
              <Input
                label="Pack Weight / Size"
                value={weightOrSize}
                onChange={(e) => setWeightOrSize(e.target.value)}
                placeholder="500 ml"
                required
              />
              <Input
                label="Initial Stock"
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
              />
              <Input
                label="MRP (₹)"
                type="number"
                step="0.01"
                min={1}
                value={mrp}
                onChange={(e) => setMrp(e.target.value)}
                placeholder="28"
                required
              />
              <Input
                label="Selling Price (₹)"
                type="number"
                step="0.01"
                min={1}
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                placeholder="27"
                required
              />
              <div className="md:col-span-3 space-y-3">
                <ImageUrlOrUploadField
                  label="Primary Product Image URL (https://... or /catalog/...)"
                  value={imageUrl}
                  onChange={setImageUrl}
                  folder="products"
                  placeholder="/catalog/items/... or https://cdn.example.com/image.png"
                />
                <div>
                  <label className="mb-1.5 block text-[13px] font-semibold text-[var(--foreground)]">
                    Additional Gallery Image URLs (optional, comma or newline separated)
                  </label>
                  <textarea
                    rows={2}
                    value={extraImages}
                    onChange={(e) => setExtraImages(e.target.value)}
                    placeholder="/catalog/items/product-2.jpg, /catalog/items/product-3.jpg"
                    className="w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white p-2.5 text-sm outline-none focus:border-[var(--primary)]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 md:col-span-3">
                <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={creating}>
                  Create Product
                </Button>
              </div>
            </form>
          </Card>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          {BLINKIT_SHELF_TABS.map((tabItem) => {
            const matchedCat = tabItem.slug
              ? categoryOptions.find((c) => c.slug === tabItem.slug)
              : null;
            const active = tabItem.slug
              ? matchedCat?.id === categoryFilter
              : categoryFilter === '';
            return (
              <button
                key={tabItem.label}
                type="button"
                onClick={() => {
                  setCategoryFilter(matchedCat?.id || '');
                  setPage(1);
                }}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#0c831f] bg-[#0c831f] text-white'
                    : 'border-[var(--border)] bg-white text-[var(--foreground)] hover:bg-[var(--surface-soft)]'
                }`}
              >
                {tabItem.label}
              </button>
            );
          })}
        </div>

        <Card padding="none" className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--divider)] p-4">
            <div className="relative min-w-[220px] flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by product name or SKU..."
                className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-soft)] pl-9 pr-3 text-sm outline-none focus:border-[var(--primary)] focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm outline-none"
              >
                <option value="">All Categories ({categoryOptions.length})</option>
                {categoryOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>

              <select
                value={brandFilter}
                onChange={(e) => {
                  setBrandFilter(e.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm outline-none"
              >
                <option value="">All Brands</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>

              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value as 'all' | 'in' | 'low' | 'out')}
                className="h-10 rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm outline-none"
              >
                <option value="all">All Stock Levels</option>
                <option value="in">In Stock (&gt; 5)</option>
                <option value="low">Low Stock (1–5)</option>
                <option value="out">Out of Stock (0)</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] text-left text-sm">
              <thead className="border-b border-[var(--divider)] bg-[var(--surface-soft)] text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Brand</th>
                  <th className="px-4 py-3">Variants</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--divider)]">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-[var(--muted)]">
                      Loading products...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-[var(--muted)]">
                      No products match your filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => {
                    const totalQty = stockTotal(p);
                    const stockTone =
                      totalQty === 0 ? 'red' : totalQty <= 5 ? 'amber' : 'green';
                    return (
                      <tr key={p.id} className="hover:bg-[var(--surface-soft)]/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <CatalogThumb src={p.imageUrl} alt={p.name} />
                            <div className="min-w-0">
                              <Link
                                href={`/catalog/products/${p.id}`}
                                className="block truncate font-semibold text-[var(--foreground)] hover:text-[#0c831f]"
                              >
                                {p.name}
                              </Link>
                              <span className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-[var(--muted)]">
                                <span>{p.variant?.sku || p.slug}</span>
                                {p.images?.length > 1 ? (
                                  <span className="rounded bg-[var(--surface-soft)] px-1.5 py-0.5 font-sans text-[10px] font-semibold text-[var(--foreground)]">
                                    {p.images.length} photos
                                  </span>
                                ) : null}
                                {p.shelfPosition != null ? (
                                  <span className="rounded bg-[#e4f5e8] px-1.5 py-0.5 font-sans text-[10px] font-semibold text-[#0c831f]">
                                    Home #{p.shelfPosition + 1}
                                  </span>
                                ) : null}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[var(--muted-foreground)]">
                          {p.category?.name || '—'}
                        </td>
                        <td className="px-4 py-3 text-[var(--muted-foreground)]">
                          {p.brand?.name || '—'}
                        </td>
                        <td className="px-4 py-3 font-medium">
                          {p.variants?.length || (p.variant ? 1 : 0)}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[var(--foreground)]">
                          {priceRangeLabel(p)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill tone={stockTone}>{totalQty} units</StatusPill>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            disabled={!canManage || busyId === p.id}
                            onClick={() => void toggleActive(p)}
                          >
                            <StatusPill tone={p.isActive ? 'green' : 'neutral'}>
                              {p.isActive ? 'Active' : 'Inactive'}
                            </StatusPill>
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1.5">
                            <a
                              href={`${STOREFRONT_URL}/pr/${p.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-semibold text-[#0c831f] hover:bg-[#e4f5e8]"
                            >
                              Storefront
                              <ExternalLink className="h-3 w-3" />
                            </a>
                            <Link
                              href={`/catalog/products/${p.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-semibold text-[var(--foreground)] hover:bg-white"
                            >
                              Manage
                            </Link>
                            {canManage ? (
                              <button
                                type="button"
                                disabled={busyId === p.id}
                                onClick={() => void handleDelete(p)}
                                className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"
                                aria-label={`Delete ${p.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--divider)] px-4 py-3 text-xs text-[var(--muted)]">
            <span>
              Showing {filtered.length} of {pagination.total} products (Page {pagination.page} of{' '}
              {pagination.totalPages || 1})
            </span>
            <div className="flex items-center gap-2">
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                aria-label="Rows per page"
                className="h-8 rounded border border-[var(--border)] bg-white px-2 text-xs text-[var(--foreground)]"
              >
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
                <option value={100}>100 / page</option>
                <option value={200}>200 / page</option>
              </select>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= (pagination.totalPages || 1)}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </PermissionGate>
  );
}
