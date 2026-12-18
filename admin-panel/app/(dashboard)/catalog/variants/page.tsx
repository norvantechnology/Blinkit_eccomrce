'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, Search } from 'lucide-react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusPill, apiErrorMessage } from '@/components/catalog/CatalogUi';
import { productsService, type AdminProduct, type AdminVariant } from '@/services/products.service';

interface FlatVariant extends AdminVariant {
  productId: string;
  productName: string;
}

export default function VariantsPage() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<
    Record<string, { mrp: string; sellingPrice: string; stock: string }>
  >({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    productsService
      .list({ q: search.trim() || undefined, page, limit: 50 })
      .then((res) => {
        setProducts(res.products);
        setTotal(res.pagination.total);
        setTotalPages(res.pagination.totalPages);
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load variants')))
      .finally(() => setLoading(false));
  }, [search, page]);

  useEffect(() => {
    const id = window.setTimeout(load, 150);
    return () => window.clearTimeout(id);
  }, [load]);

  const flatRows = useMemo<FlatVariant[]>(() => {
    const rows: FlatVariant[] = [];
    for (const p of products) {
      const list = p.variants?.length ? p.variants : p.variant ? [p.variant] : [];
      for (const v of list) {
        rows.push({
          ...v,
          productId: p.id,
          productName: p.name,
        });
      }
    }
    const q = search.trim().toLowerCase();
    return q
      ? rows.filter(
          (r) =>
            r.sku.toLowerCase().includes(q) ||
            r.productName.toLowerCase().includes(q) ||
            r.weightOrSize.toLowerCase().includes(q),
        )
      : rows;
  }, [products, search]);

  const setDraft = (
    v: FlatVariant,
    field: 'mrp' | 'sellingPrice' | 'stock',
    value: string,
  ) => {
    setDrafts((prev) => {
      const cur = prev[v.id] || {
        mrp: String(v.mrp),
        sellingPrice: String(v.sellingPrice),
        stock: String(v.stock),
      };
      return { ...prev, [v.id]: { ...cur, [field]: value } };
    });
  };

  const saveRow = async (v: FlatVariant) => {
    const d = drafts[v.id];
    if (!d) return;
    setSavingId(v.id);
    setError('');
    try {
      const mrp = Number(d.mrp);
      const sellingPrice = Number(d.sellingPrice);
      const disc =
        mrp > sellingPrice ? Math.round(((mrp - sellingPrice) / mrp) * 10000) / 100 : 0;
      await productsService.updateVariant(v.productId, v.id, {
        mrp,
        sellingPrice,
        discountPercent: disc,
        stock: Number(d.stock),
      });
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[v.id];
        return next;
      });
      setMessage(`Updated ${v.sku}`);
      window.setTimeout(() => setMessage(''), 2000);
      load();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save variant'));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <PermissionGate
      permission="products.manage"
      fallback={<PageHeader title="Variants" description="You need products.manage permission." />}
    >
      <div className="w-full space-y-5">
        <PageHeader
          title="SKUs & Quick Pricing"
          description="Flat view across every variant SKU for fast MRP, selling price, and stock edits."
        />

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

        <Card padding="none" className="overflow-hidden">
          <div className="border-b border-[var(--divider)] p-4">
            <div className="relative max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search SKU, pack size, or product..."
                className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-soft)] pl-9 pr-3 text-sm outline-none focus:border-[var(--primary)] focus:bg-white"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-[var(--divider)] bg-[var(--surface-soft)] text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">MRP (₹)</th>
                  <th className="px-4 py-3">Selling Price (₹)</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Save</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--divider)]">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-[var(--muted)]">
                      Loading variants...
                    </td>
                  </tr>
                ) : flatRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-[var(--muted)]">
                      No variants found.
                    </td>
                  </tr>
                ) : (
                  flatRows.map((v) => {
                    const d = drafts[v.id];
                    const dirty = Boolean(d);
                    return (
                      <tr key={v.id} className="hover:bg-[var(--surface-soft)]/70">
                        <td className="px-4 py-3 font-mono text-xs font-semibold">{v.sku}</td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/catalog/products/${v.productId}`}
                            className="font-semibold text-[var(--foreground)] hover:text-[#0c831f]"
                          >
                            {v.productName}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-[var(--muted-foreground)]">{v.weightOrSize}</td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            step="0.01"
                            value={d ? d.mrp : String(v.mrp)}
                            onChange={(e) => setDraft(v, 'mrp', e.target.value)}
                            className="h-9 w-24 rounded-lg border border-[var(--border)] bg-white px-2.5 text-sm outline-none focus:border-[var(--primary)]"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            step="0.01"
                            value={d ? d.sellingPrice : String(v.sellingPrice)}
                            onChange={(e) => setDraft(v, 'sellingPrice', e.target.value)}
                            className="h-9 w-24 rounded-lg border border-[var(--border)] bg-white px-2.5 text-sm font-semibold text-[#0c831f] outline-none focus:border-[var(--primary)]"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min={0}
                            value={d ? d.stock : String(v.stock)}
                            onChange={(e) => setDraft(v, 'stock', e.target.value)}
                            className="h-9 w-20 rounded-lg border border-[var(--border)] bg-white px-2.5 text-sm outline-none focus:border-[var(--primary)]"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill tone={v.isActive ? 'green' : 'neutral'}>
                            {v.isActive ? 'Active' : 'Inactive'}
                          </StatusPill>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            type="button"
                            size="sm"
                            variant={dirty ? 'primary' : 'outline'}
                            disabled={!dirty}
                            loading={savingId === v.id}
                            leftIcon={<Check className="h-3.5 w-3.5" />}
                            onClick={() => void saveRow(v)}
                          >
                            Save
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--divider)] px-4 py-3 text-xs text-[var(--muted)]">
            <span>
              Total {total} products ({flatRows.length} SKUs on Page {page} of {totalPages})
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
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
