'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { StatusPill, apiErrorMessage } from '@/components/catalog/CatalogUi';
import { paymentsService, type AdminPaymentRow } from '@/services/payments.service';

export default function PaymentRefundsPage() {
  const [refunds, setRefunds] = useState<AdminPaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    paymentsService
      .list({ status: 'refunded' })
      .then(setRefunds)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load payment refunds')))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PermissionGate permission="payments.refund" fallback={<PageHeader title="Payment Refunds" description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader title="Payment Refunds" description="Completed gateway and wallet refunds across orders." />
        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-[var(--divider)] bg-[var(--surface-soft)] text-xs font-semibold uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--divider)]">
                {loading ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-[var(--muted)]">Loading refunds...</td></tr>
                ) : refunds.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-[var(--muted)]">No refunded payments yet.</td></tr>
                ) : (
                  refunds.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold">
                        <Link href={`/orders/${p.orderId}`} className="text-[#0c831f] hover:underline">{p.orderNumber}</Link>
                      </td>
                      <td className="px-4 py-3">{p.customer?.name || p.customer?.phone || 'Customer'}</td>
                      <td className="px-4 py-3 uppercase text-xs font-semibold">{p.method}</td>
                      <td className="px-4 py-3 font-semibold">₹{p.amount}</td>
                      <td className="px-4 py-3"><StatusPill tone="amber">{p.status}</StatusPill></td>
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
