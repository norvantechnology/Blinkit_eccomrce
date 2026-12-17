'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, Search } from 'lucide-react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusPill, apiErrorMessage } from '@/components/catalog/CatalogUi';
import { inventoryService, type InventoryRow } from '@/services/products.service';

export default function InventoryPage() {
  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [draftQty, setDraftQty] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    inventoryService
      .list()
      .then(setRows)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load dark-store inventory')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    let low = 0;
    let out = 0;
    for (const r of rows) {
      if (r.quantityAvailable === 0) out += 1;
      else if (r.quantityAvailable <= r.lowStockThreshold) low += 1;
    }
    return { total: rows.length, inStock: rows.length - out - low, low, out };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === 'out' && r.quantityAvailable !== 0) return false;
      if (filter === 'low' && (r.quantityAvailable === 0 || r.quantityAvailable > r.lowStockThreshold)) {
        return false;
      }
      if (q) {
        const prod = (r.product?.name || '').toLowerCase();
        const sku = (r.sku || '').toLowerCase();
        if (!prod.includes(q) && !sku.includes(q)) return false;
      }
      return true;
    });
  }, [rows, filter, search]);

  const adjust = async (variantId: string, body: { delta?: number; quantityAvailable?: number }) => {
    setBusyId(variantId);
    setError('');
    try {
      const updated = await inventoryService.adjust(variantId, body);
      setRows((prev) => prev.map((r) => (r.variantId === variantId ? { ...r, ...updated } : r)));
      setDraftQty((prev) => {
        const next = { ...prev };
        delete next[variantId];
        return next;
      });
      setMessage('Inventory adjusted');
      window.setTimeout(() => setMessage(''), 2000);
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to update inventory'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PermissionGate
      permission="inventory.manage"
      fallback={<PageHeader title="Inventory" description="You need inventory.manage permission." />}
    >
      <div className="w-full space-y-5">
        <PageHeader
          title="Dark Store Inventory"
          description="Monitor available/reserved stock and execute instant SKU stock adjustments."
        />

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card padding="sm">
            <p className="text-xs font-medium text-[var(--muted)]">Total SKUs</p>
            <p className="mt-1 text-2xl font-bold text-[var(--foreground)]">{stats.total}</p>
          </Card>
          <Card padding="sm">
            <p className="text-xs font-medium text-[#0c831f]">In Stock</p>
            <p className="mt-1 text-2xl font-bold text-[#0c831f]">{stats.inStock}</p>
          </Card>
          <Card padding="sm">
            <p className="text-xs font-medium text-amber-700">Low Stock</p>
            <p className="mt-1 text-2xl font-bold text-amber-700">{stats.low}</p>
          </Card>
          <Card padding="sm">
            <p className="text-xs font-medium text-red-600">Out of Stock</p>
            <p className="mt-1 text-2xl font-bold text-red-600">{stats.out}</p>
          </Card>
        </div>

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
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--divider)] p-4">
            <div className="relative min-w-[220px] flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SKU or product..."
                className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-soft)] pl-9 pr-3 text-sm outline-none focus:border-[var(--primary)] focus:bg-white"
              />
            </div>

            <div className="flex rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-1">
              {(
                [
                  { id: 'all', label: `All (${stats.total})` },
                  { id: 'low', label: `Low Stock (${stats.low})` },
                  { id: 'out', label: `Out of Stock (${stats.out})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    filter === tab.id
                      ? 'bg-[#0c831f] text-white'
                      : 'text-[var(--muted-foreground)] hover:bg-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-[var(--divider)] bg-[var(--surface-soft)] text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Product & Pack</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Available</th>
                  <th className="px-4 py-3">Reserved</th>
                  <th className="px-4 py-3">Threshold</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Quick Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--divider)]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[var(--muted)]">
                      Loading inventory...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[var(--muted)]">
                      No inventory rows match your filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => {
                    const tone =
                      r.quantityAvailable === 0
                        ? 'red'
                        : r.quantityAvailable <= r.lowStockThreshold
                          ? 'amber'
                          : 'green';
                    const statusText =
                      r.quantityAvailable === 0
                        ? 'Out of stock'
                        : r.quantityAvailable <= r.lowStockThreshold
                          ? 'Low stock'
                          : 'Healthy';
                    const qtyValue = draftQty[r.variantId] ?? String(r.quantityAvailable);

                    return (
                      <tr key={r.id} className="hover:bg-[var(--surface-soft)]/70">
                        <td className="px-4 py-3">
                          {r.product ? (
                            <Link
                              href={`/catalog/products/${r.product.id}`}
                              className="font-semibold text-[var(--foreground)] hover:text-[#0c831f]"
                            >
                              {r.product.name}
                            </Link>
                          ) : (
                            '—'
                          )}
                          {r.weightOrSize ? (
                            <p className="text-xs text-[var(--muted)]">{r.weightOrSize}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">{r.sku || '—'}</td>
                        <td className="px-4 py-3 font-bold">{r.quantityAvailable}</td>
                        <td className="px-4 py-3 text-[var(--muted)]">{r.quantityReserved}</td>
                        <td className="px-4 py-3 text-[var(--muted)]">{r.lowStockThreshold}</td>
                        <td className="px-4 py-3">
                          <StatusPill tone={tone}>{statusText}</StatusPill>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === r.variantId || r.quantityAvailable <= 0}
                              onClick={() => void adjust(r.variantId, { delta: -1 })}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-white hover:bg-[var(--surface-soft)] disabled:opacity-40"
                              title="Decrease by 1"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              value={qtyValue}
                              onChange={(e) =>
                                setDraftQty((p) => ({ ...p, [r.variantId]: e.target.value }))
                              }
                              className="h-8 w-16 rounded-lg border border-[var(--border)] bg-white px-2 text-center text-sm font-semibold outline-none focus:border-[var(--primary)]"
                            />
                            <button
                              type="button"
                              disabled={busyId === r.variantId}
                              onClick={() => void adjust(r.variantId, { delta: 1 })}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-white hover:bg-[var(--surface-soft)] disabled:opacity-40"
                              title="Increase by 1"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            {draftQty[r.variantId] !== undefined ? (
                              <Button
                                type="button"
                                size="sm"
                                loading={busyId === r.variantId}
                                onClick={() =>
                                  void adjust(r.variantId, {
                                    quantityAvailable: Math.max(0, Number(qtyValue) || 0),
                                  })
                                }
                              >
                                Set
                              </Button>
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
        </Card>
      </div>
    </PermissionGate>
  );
}
