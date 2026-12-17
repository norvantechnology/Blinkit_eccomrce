'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusPill, apiErrorMessage } from '@/components/catalog/CatalogUi';
import { ordersService, type AdminOrderIssue } from '@/services/orders.service';

export default function SupportTicketsPage() {
  const [issues, setIssues] = useState<AdminOrderIssue[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const reload = (status?: string) => {
    setLoading(true);
    ordersService
      .listIssues(status ? { status } : undefined)
      .then(setIssues)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load support tickets')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    ordersService
      .listIssues(statusFilter ? { status: statusFilter } : undefined)
      .then(setIssues)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load support tickets')))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  const resolveIssue = async (id: string, status: 'in_review' | 'resolved' | 'rejected') => {
    setError('');
    try {
      await ordersService.updateIssue(id, status);
      setMessage(`Ticket marked ${status}`);
      reload(statusFilter);
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to update ticket'));
    }
  };

  return (
    <PermissionGate permission="support.manage" fallback={<PageHeader title="Support Tickets" description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader
          title="Support Tickets"
          description="Resolve customer missing-item, damaged-item, late-delivery, and refund escalation tickets."
        />

        {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{message}</div> : null}
        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</div> : null}

        <Card padding="md" className="flex flex-wrap items-center gap-2">
          {['', 'open', 'in_review', 'resolved', 'rejected'].map((st) => (
            <button
              key={st || 'all'}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize ${
                statusFilter === st ? 'bg-[#0c831f] text-white' : 'bg-slate-100 text-[var(--foreground)] hover:bg-slate-200'
              }`}
            >
              {st ? st.replace(/_/g, ' ') : 'All Tickets'}
            </button>
          ))}
        </Card>

        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-slate-50 text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Issue Type & Description</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {loading ? (
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-[var(--muted)]">Loading tickets…</td></tr>
                ) : issues.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-[var(--muted)]">No support tickets found.</td></tr>
                ) : (
                  issues.map((issue) => (
                    <tr key={issue.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-medium">
                        {issue.order ? (
                          <Link href={`/orders/${issue.order.id}`} className="text-[#0c831f] hover:underline">
                            {issue.order.orderNumber}
                          </Link>
                        ) : (
                          issue.orderId.slice(0, 8)
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium">{issue.user?.name || 'Customer'}</p>
                        <p className="text-[var(--muted)]">{issue.user?.phone || issue.user?.email || '—'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium capitalize">{issue.type.replace(/_/g, ' ')}</p>
                        <p className="text-xs text-[var(--muted)]">{issue.description || 'No description provided'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill tone={issue.status === 'resolved' ? 'green' : issue.status === 'rejected' ? 'red' : 'amber'}>
                          {issue.status.replace(/_/g, ' ')}
                        </StatusPill>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-2">
                          {issue.status !== 'resolved' ? (
                            <Button size="sm" onClick={() => resolveIssue(issue.id, 'resolved')}>Resolve</Button>
                          ) : null}
                          {issue.status === 'open' ? (
                            <Button size="sm" variant="secondary" onClick={() => resolveIssue(issue.id, 'in_review')}>Review</Button>
                          ) : null}
                        </div>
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
