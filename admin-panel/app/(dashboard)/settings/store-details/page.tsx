'use client';

import { FormEvent, useEffect, useState } from 'react';
import { FileUpload } from '@/components/ui/FileUpload';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { UploadedFile } from '@/services/uploads.service';
import { storeSettingsService, type FeeSettings } from '@/services/store-settings.service';

export default function StoreDetailsPage() {
  const [logo, setLogo] = useState<UploadedFile | null>(null);
  const [fees, setFees] = useState<FeeSettings | null>(null);
  const [loadingFees, setLoadingFees] = useState(true);
  const [savingFees, setSavingFees] = useState(false);
  const [feeMsg, setFeeMsg] = useState('');
  const [feeErr, setFeeErr] = useState('');

  useEffect(() => {
    storeSettingsService
      .getFees()
      .then(setFees)
      .catch(() => setFeeErr('Could not load fee settings'))
      .finally(() => setLoadingFees(false));
  }, []);

  const saveFees = async (e: FormEvent) => {
    e.preventDefault();
    if (!fees) return;
    setSavingFees(true);
    setFeeErr('');
    setFeeMsg('');
    try {
      const updated = await storeSettingsService.updateFees({
        deliveryFee: fees.deliveryFee,
        freeDeliveryAbove: fees.freeDeliveryAbove,
        handlingFee: fees.handlingFee,
        smallCartFee: fees.smallCartFee,
        smallCartAbove: fees.smallCartAbove,
        surgeMode: fees.surgeMode,
        surgeFee: fees.surgeFee,
        surgeAbove: fees.surgeAbove,
        orderThreshold: fees.orderThreshold,
      });
      setFees(updated);
      setFeeMsg('Fee & high demand surge settings saved');
    } catch {
      setFeeErr('Failed to save fee settings');
    } finally {
      setSavingFees(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#1f1f1f]">Store Details</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Manage store assets, delivery fees, small cart fee, and high demand surge settings.
        </p>
      </div>

      <Card className="space-y-4" padding="md">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Delivery, Small Cart &amp; High Demand Surge</h2>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Auto mode turns surge on during peak hours (12:00–14:30, 19:00–22:00 IST) or when open orders meet the threshold.
            </p>
          </div>
          {fees ? (
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                fees.surgeActiveNow ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {fees.surgeActiveNow ? 'Surge active' : 'Normal demand'}
            </span>
          ) : null}
        </div>

        {loadingFees ? (
          <p className="text-sm text-[var(--muted-foreground)]">Loading fee settings…</p>
        ) : fees ? (
          <form onSubmit={saveFees} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#363636]">
                High demand surge mode
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'auto', label: 'Auto (when needed)' },
                    { id: 'on', label: 'Always On' },
                    { id: 'off', label: 'Off' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFees({ ...fees, surgeMode: opt.id })}
                    className={`h-9 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                      fees.surgeMode === opt.id
                        ? 'border-[var(--primary)] bg-[var(--primary-muted)] text-[var(--primary)]'
                        : 'border-[var(--border)] bg-white text-[#555]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Delivery charge (₹)"
                type="number"
                min={0}
                value={fees.deliveryFee}
                onChange={(e) => setFees({ ...fees, deliveryFee: Number(e.target.value) || 0 })}
              />
              <Input
                label="Free delivery above (₹)"
                type="number"
                min={0}
                value={fees.freeDeliveryAbove}
                onChange={(e) => setFees({ ...fees, freeDeliveryAbove: Number(e.target.value) || 0 })}
              />
              <Input
                label="Handling charge (₹)"
                type="number"
                min={0}
                value={fees.handlingFee}
                onChange={(e) => setFees({ ...fees, handlingFee: Number(e.target.value) || 0 })}
              />
              <Input
                label="Small cart charge (₹)"
                type="number"
                min={0}
                value={fees.smallCartFee}
                onChange={(e) => setFees({ ...fees, smallCartFee: Number(e.target.value) || 0 })}
              />
              <Input
                label="Small cart free above (₹)"
                type="number"
                min={0}
                value={fees.smallCartAbove}
                onChange={(e) => setFees({ ...fees, smallCartAbove: Number(e.target.value) || 0 })}
              />
              <Input
                label="High demand surge charge (₹)"
                type="number"
                min={0}
                value={fees.surgeFee}
                onChange={(e) => setFees({ ...fees, surgeFee: Number(e.target.value) || 0 })}
              />
              <Input
                label="No surge charge above (₹)"
                type="number"
                min={0}
                value={fees.surgeAbove}
                onChange={(e) => setFees({ ...fees, surgeAbove: Number(e.target.value) || 0 })}
              />
              <Input
                label="Auto surge open-orders threshold"
                type="number"
                min={1}
                value={fees.orderThreshold}
                onChange={(e) => setFees({ ...fees, orderThreshold: Math.max(1, Number(e.target.value) || 1) })}
              />
            </div>

            {feeErr ? <p className="text-xs text-red-600">{feeErr}</p> : null}
            {feeMsg ? <p className="text-xs text-emerald-700">{feeMsg}</p> : null}

            <Button type="submit" disabled={savingFees}>
              {savingFees ? 'Saving…' : 'Save fee settings'}
            </Button>
          </form>
        ) : null}
      </Card>

      <Card className="space-y-4" padding="md">
        <div>
          <h2 className="text-sm font-semibold">Store logo</h2>
          <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
            JPEG, PNG, WebP, GIF, or PDF - max 10MB
          </p>
        </div>

        <FileUpload
          folder="banners"
          label="Upload logo"
          value={logo?.url}
          onUploaded={setLogo}
          onClear={() => setLogo(null)}
        />

        {logo ? (
          <div className="rounded-lg bg-[var(--surface-muted)] p-3 text-xs text-[#1f1f1f]">
            <p>
              <span className="font-medium">key:</span> {logo.key}
            </p>
            <p className="mt-1 break-all">
              <span className="font-medium">url:</span> {logo.url}
            </p>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
