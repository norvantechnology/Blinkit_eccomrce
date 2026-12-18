'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, RefreshCw, Search } from 'lucide-react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusPill, apiErrorMessage } from '@/components/catalog/CatalogUi';
import {
  ordersService,
  type AdminOrderIssue,
  type AdminOrderRow,
  type OrderStatus,
} from '@/services/orders.service';

const ORDER_STATUSES: OrderStatus[] = [
  'placed',
  'accepted',
  'picking',
  'packing',
  'rider_assigned',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'returned',
];

function statusTone(status: string): 'green' | 'amber' | 'red' | 'neutral' {
  if (status === 'delivered' || status === 'resolved') return 'green';
  if (status === 'cancelled' || status === 'returned' || status === 'rejected') return 'red';
  if (status === 'out_for_delivery' || status === 'in_review' || status === 'open') return 'amber';
  return 'neutral';
}

export function OrdersView({
  mode = 'all',
  title,
  description,
  permission = 'orders.view',
}: {
  mode?: 'all' | 'cancellations' | 'returns' | 'refunds' | 'disputes';
  title: string;
  description: string;
  permission?: string;
}) {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [issues, setIssues] = useState<AdminOrderIssue[]>([]);
  const [statusFilter, setStatusFilter] = useState(
    mode === 'cancellations' ? 'cancelled' : mode === 'returns' ? 'returned' : '',
  );
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const isIssueMode = mode === 'disputes' || mode === 'returns';

  const loadData = useCallback(() => {
    setLoading(true);
    setError('');
    if (isIssueMode) {
      Promise.all([
        ordersService.listIssues({ type: mode === 'returns' ? 'return' : undefined }),
        ordersService.list({ status: mode === 'returns' ? 'returned' : undefined, q: search.trim() || undefined, page, limit: 25 }),
      ])
        .then(([iss, ord]) => {
          setIssues(iss);
          setOrders(ord.orders);
          setTotal(ord.pagination.total);
          setTotalPages(ord.pagination.totalPages);
        })
        .catch((err) => setError(apiErrorMessage(err, 'Could not load order issues')))
        .finally(() => setLoading(false));
      return;
    }

    ordersService
      .list({
        status: statusFilter || undefined,
        q: search.trim() || undefined,
        page,
        limit: 25,
      })
      .then((res) => {
        const rows =
          mode === 'refunds'
            ? res.orders.filter(
                (o) =>
                  o.payment?.status === 'refunded' ||
                  o.status === 'cancelled' ||
                  o.status === 'returned',
              )
            : res.orders;
        setOrders(rows);
        setTotal(mode === 'refunds' ? rows.length : res.pagination.total);
        setTotalPages(mode === 'refunds' ? 1 : res.pagination.totalPages);
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load orders')))
      .finally(() => setLoading(false));
  }, [isIssueMode, mode, statusFilter, search, page]);

  useEffect(() => {
    const id = window.setTimeout(loadData, 150);
    return () => window.clearTimeout(id);
  }, [loadData]);

  const flash = (text: string) => {
    setMessage(text);
    window.setTimeout(() => setMessage(''), 2500);
  };

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setBusyId(orderId);
    setError('');
    try {
      await ordersService.updateStatus(orderId, { status: nextStatus });
      flash(`Order updated to ${nextStatus}`);
      loadData();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not update order status'));
    } finally {
      setBusyId(null);
    }
  };

  const handleRefund = async (order: AdminOrderRow) => {
    if (!window.confirm(`Issue ₹${order.totalAmount} wallet refund for ${order.orderNumber}?`)) return;
    setBusyId(order.id);
    setError('');
    try {
      const res = await ordersService.refund(order.id, {
        amount: order.totalAmount,
        reason: `Admin refund for ${order.orderNumber}`,
      });
      flash(`Refunded ₹${res.refundedAmount} to customer wallet`);
      loadData();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not process refund'));
    } finally {
      setBusyId(null);
    }
  };

  const handleResolveIssue = async (issueId: string, nextStatus: string) => {
    setBusyId(issueId);
    setError('');
    try {
      await ordersService.updateIssue(issueId, nextStatus);
      flash(`Issue marked ${nextStatus}`);
      loadData();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not update issue'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PermissionGate permission={permission} fallback={<PageHeader title={title} description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader title={title} description={description}>
          <Button type="button" variant="outline" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={loadData}>
            Refresh
          </Button>
        </PageHeader>

        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        ) : null}
        {message ? (
          <div className="rounded-xl border border-[#b7ceb9] bg-[#e4f5e8] px-4 py-3 text-sm font-medium text-[#0c831f]">
            {message}
          </div>
        ) : null}

        {isIssueMode ? (
          <Card padding="none" className="overflow-hidden">
            <div className="border-b border-[var(--divider)] px-4 py-3 text-sm font-semibold text-[var(--foreground)]">
              Reported Order Issues &amp; Disputes ({issues.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-[var(--divider)] bg-[var(--surface-soft)] text-xs font-semibold uppercase text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--divider)]">
                  {issues.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-[var(--muted)]">
                        {loading ? 'Loading issues...' : 'No reported issues or disputes.'}
                      </td>
                    </tr>
                  ) : (
                    issues.map((iss) => (
                      <tr key={iss.id} className="hover:bg-[var(--surface-soft)]/70">
                        <td className="px-4 py-3 font-mono text-xs font-semibold">
                          {iss.order ? (
                            <Link href={`/orders/${iss.order.id}`} className="text-[#0c831f] hover:underline">
                              {iss.order.orderNumber}
                            </Link>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-4 py-3">{iss.user?.name || iss.user?.phone || 'Customer'}</td>
                        <td className="px-4 py-3 uppercase text-xs font-semibold">{iss.type}</td>
                        <td className="px-4 py-3 max-w-md truncate">{iss.description}</td>
                        <td className="px-4 py-3">
                          <StatusPill tone={statusTone(iss.status)}>{iss.status}</StatusPill>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={busyId === iss.id || iss.status === 'resolved'}
                              onClick={() => void handleResolveIssue(iss.id, 'resolved')}
                            >
                              Resolve
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={busyId === iss.id || iss.status === 'rejected'}
                              onClick={() => void handleResolveIssue(iss.id, 'rejected')}
                            >
                              Reject
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        ) : null}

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
                placeholder="Search order #, customer name, or phone..."
                className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-soft)] pl-9 pr-3 text-sm outline-none focus:border-[var(--primary)] focus:bg-white"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm outline-none"
            >
              <option value="">All Statuses</option>
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-[var(--divider)] bg-[var(--surface-soft)] text-xs font-semibold uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Order #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Order Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--divider)]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[var(--muted)]">
                      Loading orders...
                    </td>
                  </tr>
                ) : orders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[var(--muted)]">
                      No orders found for this view.
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id} className="hover:bg-[var(--surface-soft)]/70">
                      <td className="px-4 py-3">
                        <Link href={`/orders/${o.id}`} className="font-mono text-xs font-semibold text-[#0c831f] hover:underline">
                          {o.orderNumber}
                        </Link>
                        <div className="text-[11px] text-[var(--muted)]">
                          {new Date(o.createdAt).toLocaleString('en-IN')}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[var(--foreground)]">{o.customer?.name || 'Customer'}</div>
                        <div className="text-xs text-[var(--muted)]">{o.customer?.phone || o.customer?.email || '—'}</div>
                      </td>
                      <td className="px-4 py-3">{o.itemCount} items</td>
                      <td className="px-4 py-3 font-semibold">₹{o.totalAmount}</td>
                      <td className="px-4 py-3">
                        <span className="mr-1.5 uppercase text-xs font-semibold">{o.payment?.method || 'cod'}</span>
                        <StatusPill tone={o.payment?.status === 'success' ? 'green' : o.payment?.status === 'refunded' ? 'amber' : 'neutral'}>
                          {o.payment?.status || 'pending'}
                        </StatusPill>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={o.status}
                          disabled={busyId === o.id}
                          onChange={(e) => void handleStatusChange(o.id, e.target.value as OrderStatus)}
                          className="h-8 rounded border border-[var(--border)] bg-white px-2 text-xs font-semibold outline-none"
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s.replace(/_/g, ' ')}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Link
                            href={`/orders/${o.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-semibold hover:bg-white"
                          >
                            Details
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                          {o.payment?.status !== 'refunded' ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={busyId === o.id}
                              onClick={() => void handleRefund(o)}
                            >
                              Refund
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--divider)] px-4 py-3 text-xs text-[var(--muted)]">
            <span>
              Total {total} orders (Page {page} of {totalPages})
            </span>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </PermissionGate>
  );
}
