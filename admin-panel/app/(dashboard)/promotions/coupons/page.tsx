'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { StatusPill, apiErrorMessage } from '@/components/catalog/CatalogUi';
import { couponsService, type AdminCoupon } from '@/services/promotions.service';

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'flat' | 'percent'>('flat');
  const [discountValue, setDiscountValue] = useState('50');
  const [minOrderValue, setMinOrderValue] = useState('199');
  const [maxDiscount, setMaxDiscount] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    couponsService
      .list()
      .then(setCoupons)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load coupons')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    couponsService
      .list()
      .then(setCoupons)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load coupons')))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await couponsService.create({
        code: code.trim().toUpperCase(),
        description: description.trim() || null,
        discountType,
        discountValue: Number(discountValue),
        minOrderValue: Number(minOrderValue) || 0,
        maxDiscount: maxDiscount ? Number(maxDiscount) : null,
      });
      setShowCreate(false);
      setCode('');
      setDescription('');
      setMessage('Coupon created');
      load();
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to create coupon'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c: AdminCoupon) => {
    try {
      await couponsService.update(c.id, { isActive: !c.isActive });
      setCoupons((prev) => prev.map((x) => (x.id === c.id ? { ...x, isActive: !c.isActive } : x)));
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to update coupon'));
    }
  };

  const removeCoupon = async (c: AdminCoupon) => {
    if (!window.confirm(`Delete coupon "${c.code}"?`)) return;
    try {
      await couponsService.remove(c.id);
      setCoupons((prev) => prev.filter((x) => x.id !== c.id));
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to delete coupon'));
    }
  };

  return (
    <PermissionGate permission="coupons.manage" fallback={<PageHeader title="Coupons" description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader title="Coupons & Promo Codes" description="Create and toggle Blinkit-style cart discount codes.">
          <Button type="button" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowCreate((v) => !v)}>
            Add Coupon
          </Button>
        </PageHeader>

        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}
        {message ? <div className="rounded-xl border border-[#b7ceb9] bg-[#e4f5e8] px-4 py-3 text-sm font-medium text-[#0c831f]">{message}</div> : null}

        {showCreate ? (
          <Card padding="md">
            <div className="mb-3 flex items-center justify-between border-b border-[var(--divider)] pb-2">
              <h2 className="text-sm font-semibold">New Coupon</h2>
              <button type="button" onClick={() => setShowCreate(false)}><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={(e) => void handleCreate(e)} className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Input label="Coupon Code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="BLINKIT50" required />
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold">Discount Type</label>
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as 'flat' | 'percent')}
                  className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm"
                >
                  <option value="flat">Flat (₹)</option>
                  <option value="percent">Percentage (%)</option>
                </select>
              </div>
              <Input label="Discount Value" type="number" min={1} value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} required />
              <Input label="Min Order Value (₹)" type="number" min={0} value={minOrderValue} onChange={(e) => setMinOrderValue(e.target.value)} />
              <Input label="Max Discount Cap (₹, optional)" type="number" min={0} value={maxDiscount} onChange={(e) => setMaxDiscount(e.target.value)} />
              <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Flat ₹50 off on ₹199+" />
              <div className="md:col-span-3 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
                <Button type="submit" loading={saving}>Save Coupon</Button>
              </div>
            </form>
          </Card>
        ) : null}

        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-[var(--divider)] bg-[var(--surface-soft)] text-xs font-semibold uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">Min Order</th>
                  <th className="px-4 py-3">Used</th>
                  <th className="px-4 py-3">Valid Until</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--divider)]">
                {loading ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-[var(--muted)]">Loading coupons...</td></tr>
                ) : coupons.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-[var(--muted)]">No coupons created yet.</td></tr>
                ) : (
                  coupons.map((c) => (
                    <tr key={c.id} className="hover:bg-[var(--surface-soft)]/70">
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-bold text-[#0c831f]">{c.code}</div>
                        <div className="text-xs text-[var(--muted)]">{c.description || '—'}</div>
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {c.discountType === 'percent' ? `${c.discountValue}%` : `₹${c.discountValue}`}
                      </td>
                      <td className="px-4 py-3">₹{c.minOrderValue}</td>
                      <td className="px-4 py-3">{c.usedCount}{c.totalUsageLimit ? ` / ${c.totalUsageLimit}` : ''}</td>
                      <td className="px-4 py-3 text-xs text-[var(--muted)]">{new Date(c.validTo).toLocaleDateString('en-IN')}</td>
                      <td className="px-4 py-3">
                        <button type="button" onClick={() => void toggleActive(c)}>
                          <StatusPill tone={c.isActive ? 'green' : 'neutral'}>{c.isActive ? 'Active' : 'Paused'}</StatusPill>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => void removeCoupon(c)} className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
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
