'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { StatusPill, apiErrorMessage } from '@/components/catalog/CatalogUi';
import { paymentsService, type AdminPaymentRow } from '@/services/payments.service';

export default function ReconciliationPage() {
  const [payments, setPayments] = useState<AdminPaymentRow[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    paymentsService
      .list({ status: statusFilter || undefined, method: methodFilter || undefined })
      .then(setPayments)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load payments')))
      .finally(() => setLoading(false));
  }, [statusFilter, methodFilter]);

  const totalCollected = payments.filter((p) => p.status === 'success').reduce((a, b) => a + b.amount, 0);
  const totalPending = payments.filter((p) => p.status === 'pending').reduce((a, b) => a + b.amount, 0);
  const totalRefunded = payments.filter((p) => p.status === 'refunded').reduce((a, b) => a + b.amount, 0);

  return (
    <PermissionGate permission="payments.view" fallback={<PageHeader title="Payment Reconciliation" description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader title="Payment Reconciliation" description="Track UPI, card, wallet, and COD settlements across orders." />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card padding="md"><p className="text-xs uppercase text-[var(--muted)]">Settled</p><p className="mt-1 text-2xl font-bold text-[#0c831f]">₹{totalCollected.toFixed(0)}</p></Card>
          <Card padding="md"><p className="text-xs uppercase text-[var(--muted)]">Pending</p><p className="mt-1 text-2xl font-bold text-amber-700">₹{totalPending.toFixed(0)}</p></Card>
          <Card padding="md"><p className="text-xs uppercase text-[var(--muted)]">Refunded</p><p className="mt-1 text-2xl font-bold text-red-600">₹{totalRefunded.toFixed(0)}</p></Card>
        </div>

        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}

        <Card padding="none" className="overflow-hidden">
          <div className="flex flex-wrap gap-2 border-b border-[var(--divider)] p-4">
            <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className="h-10 rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm">
              <option value="">All Methods</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="wallet">Wallet</option>
              <option value="cod">COD</option>
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-10 rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm">
              <option value="">All Statuses</option>
              <option value="success">Success</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-[var(--divider)] bg-[var(--surface-soft)] text-xs font-semibold uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--divider)]">
                {loading ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-[var(--muted)]">Loading payments...</td></tr>
                ) : payments.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-[var(--muted)]">No payment records found.</td></tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id} className="hover:bg-[var(--surface-soft)]/70">
                      <td className="px-4 py-3 font-mono text-xs font-semibold">
                        <Link href={`/orders/${p.orderId}`} className="text-[#0c831f] hover:underline">{p.orderNumber}</Link>
                      </td>
                      <td className="px-4 py-3">{p.customer?.name || p.customer?.phone || 'Customer'}</td>
                      <td className="px-4 py-3 uppercase text-xs font-semibold">{p.method}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--muted)]">{p.gatewayReference || '—'}</td>
                      <td className="px-4 py-3 font-semibold">₹{p.amount}</td>
                      <td className="px-4 py-3">
                        <StatusPill tone={p.status === 'success' ? 'green' : p.status === 'refunded' ? 'amber' : p.status === 'failed' ? 'red' : 'neutral'}>
                          {p.status}
                        </StatusPill>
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
