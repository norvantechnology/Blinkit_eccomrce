'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { CatalogThumb, StatusPill, apiErrorMessage } from '@/components/catalog/CatalogUi';
import { dealsService, type AdminDealRow } from '@/services/promotions.service';

export default function DealsPage() {
  const [deals, setDeals] = useState<AdminDealRow[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = () => {
    setLoading(true);
    dealsService
      .list()
      .then(setDeals)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load deals')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    dealsService
      .list()
      .then(setDeals)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load deals')))
      .finally(() => setLoading(false));
  }, []);

  const saveDealPrice = async (variantId: string) => {
    setError('');
    try {
      await dealsService.updatePrice(variantId, Number(priceDraft));
      setEditingId(null);
      setMessage('Deal selling price updated & live on storefront');
      load();
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to update deal price'));
    }
  };

  return (
    <PermissionGate permission="deals.manage" fallback={<PageHeader title="Deals & Offers" description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader title="Active Price Drops & Deals" description="Blinkit-style discounted SKUs shown with blue % OFF badges on storefront shelves." />

        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}
        {message ? <div className="rounded-xl border border-[#b7ceb9] bg-[#e4f5e8] px-4 py-3 text-sm font-medium text-[#0c831f]">{message}</div> : null}

        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-[var(--divider)] bg-[var(--surface-soft)] text-xs font-semibold uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Pack</th>
                  <th className="px-4 py-3">MRP</th>
                  <th className="px-4 py-3">Deal Price</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3 text-right">Adjust Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--divider)]">
                {loading ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-[var(--muted)]">Loading deals...</td></tr>
                ) : deals.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-[var(--muted)]">No discounted SKUs found.</td></tr>
                ) : (
                  deals.map((d) => (
                    <tr key={d.variantId} className="hover:bg-[var(--surface-soft)]/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <CatalogThumb src={d.product?.imageUrl} alt={d.product?.name || d.sku} />
                          <div>
                            {d.product ? (
                              <Link href={`/catalog/products/${d.product.id}`} className="font-semibold hover:text-[#0c831f]">
                                {d.product.name}
                              </Link>
                            ) : d.sku}
                            <div className="text-xs text-[var(--muted)]">{d.product?.categoryName || '—'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">{d.weightOrSize}</td>
                      <td className="px-4 py-3 text-[var(--muted)] line-through">₹{d.mrp}</td>
                      <td className="px-4 py-3 font-bold">₹{d.sellingPrice}</td>
                      <td className="px-4 py-3"><StatusPill tone="green">{Math.round(d.discountPercent)}% OFF</StatusPill></td>
                      <td className="px-4 py-3 text-right">
                        {editingId === d.variantId ? (
                          <div className="inline-flex items-center gap-1.5">
                            <input
                              type="number"
                              value={priceDraft}
                              onChange={(e) => setPriceDraft(e.target.value)}
                              className="h-8 w-20 rounded border border-[var(--border)] px-2 text-xs"
                            />
                            <Button type="button" size="sm" onClick={() => void saveDealPrice(d.variantId)}>Save</Button>
                            <Button type="button" size="sm" variant="outline" onClick={() => setEditingId(null)}>Cancel</Button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingId(d.variantId);
                              setPriceDraft(String(d.sellingPrice));
                            }}
                          >
                            Edit Deal
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </PermissionGate>
  );
}
