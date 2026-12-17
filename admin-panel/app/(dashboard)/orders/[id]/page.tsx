'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Clock, PackageCheck, Truck, UserCheck, XCircle } from 'lucide-react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusPill, apiErrorMessage } from '@/components/catalog/CatalogUi';
import { ordersService, type AdminOrderDetail, type OrderStatus } from '@/services/orders.service';
import { usersService, type AdminRiderRow } from '@/services/users.service';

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

function formatDateTime(iso?: string | null): string {
  if (!iso) return 'Pending';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatElapsed(fromIso?: string | null, toIso?: string | null): string | null {
  if (!fromIso || !toIso) return null;
  const diffSec = Math.max(0, Math.round((new Date(toIso).getTime() - new Date(fromIso).getTime()) / 1000));
  if (diffSec < 60) return `+${diffSec}s`;
  const mins = Math.round(diffSec / 60);
  if (mins < 60) return `+${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return `+${hrs}h ${rem}m`;
}

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id || '';
  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [riders, setRiders] = useState<AdminRiderRow[]>([]);
  const [selectedRiderId, setSelectedRiderId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback((showSpinner = false) => {
    if (!id) return;
    if (showSpinner) setLoading(true);
    ordersService
      .getById(id)
      .then(setOrder)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load order')))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!id) return;
    ordersService
      .getById(id)
      .then((o) => {
        setOrder(o);
        if (o.rider?.id) setSelectedRiderId(o.rider.id);
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load order')))
      .finally(() => setLoading(false));
    usersService.listRiders().then(setRiders).catch(() => {});
  }, [id]);

  const assignSelectedRider = async () => {
    if (!order || !selectedRiderId) return;
    setBusy(true);
    setError('');
    try {
      const res = await ordersService.assignRider(order.id, selectedRiderId);
      setMessage(`Assigned delivery partner ${res.rider.name}`);
      load();
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to assign delivery partner'));
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (status: OrderStatus) => {
    if (!order) return;
    setBusy(true);
    setError('');
    try {
      await ordersService.updateStatus(order.id, { status });
      setMessage(`Status updated to ${status}`);
      load();
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to update status'));
    } finally {
      setBusy(false);
    }
  };

  const issueRefund = async () => {
    if (!order || !window.confirm(`Refund ₹${order.totalAmount} to wallet?`)) return;
    setBusy(true);
    setError('');
    try {
      const res = await ordersService.refund(order.id, { amount: order.totalAmount });
      setMessage(`Refunded ₹${res.refundedAmount} to wallet`);
      load();
    } catch (err) {
      setError(apiErrorMessage(err, 'Refund failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PermissionGate permission="orders.view" fallback={<PageHeader title="Order Detail" description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader
          title={order ? `Order ${order.orderNumber}` : 'Order Detail'}
          description={order ? `Placed ${new Date(order.createdAt).toLocaleString('en-IN')}` : 'Loading order...'}
        >
          <Link href="/orders" className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 py-2 text-xs font-semibold hover:bg-[var(--surface-soft)]">
            <ArrowLeft className="h-3.5 w-3.5" />
            All Orders
          </Link>
        </PageHeader>

        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}
        {message ? <div className="rounded-xl border border-[#b7ceb9] bg-[#e4f5e8] px-4 py-3 text-sm font-medium text-[#0c831f]">{message}</div> : null}

        {loading || !order ? (
          <Card padding="lg"><p className="text-sm text-[var(--muted)]">Loading order details...</p></Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2">
              <Card padding="none" className="overflow-hidden">
                <div className="border-b border-[var(--divider)] px-4 py-3 text-sm font-semibold">
                  Items ({order.items.length})
                </div>
                <div className="divide-y divide-[var(--divider)]">
                  {order.items.map((it) => (
                    <div key={it.id} className="flex items-center justify-between px-4 py-3 text-sm">
                      <div>
                        <div className="font-semibold">{it.productNameSnapshot}</div>
                        <div className="text-xs text-[var(--muted)]">
                          {it.variant?.weightOrSize || 'Unit'} · Qty {it.quantity} × ₹{it.unitPrice}
                        </div>
                      </div>
                      <div className="font-semibold">₹{it.totalPrice}</div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-[var(--divider)] bg-[var(--surface-soft)] px-4 py-3 text-xs space-y-1">
                  <div className="flex justify-between"><span>Subtotal</span><span>₹{order.subtotal}</span></div>
                  <div className="flex justify-between"><span>Delivery + Handling</span><span>₹{order.deliveryFee + order.handlingFee}</span></div>
                  <div className="flex justify-between"><span>Discount</span><span>-₹{order.discountAmount}</span></div>
                  <div className="flex justify-between text-sm font-bold pt-1"><span>Total</span><span>₹{order.totalAmount}</span></div>
                </div>
              </Card>

              {(() => {
                const chronologicalHistory = [...(order.history || [])].sort(
                  (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
                );
                const findTime = (statuses: OrderStatus[]) =>
                  chronologicalHistory.find((h) => statuses.includes(h.status))?.createdAt || null;

                const placedAt = findTime(['placed']) || order.createdAt;
                const packedAt = findTime(['packing']);
                const riderAssignedAt = findTime(['rider_assigned']) || order.assignment?.assignedAt || null;
                const outForDeliveryAt = findTime(['out_for_delivery']) || order.assignment?.pickedUpAt || null;
                const deliveredAt = order.deliveredAt || findTime(['delivered']) || order.assignment?.deliveredAt || null;
                const cancelledAt = order.cancelledAt || findTime(['cancelled']);

                const milestones = [
                  {
                    key: 'placed',
                    label: 'Order Received',
                    sub: 'Order placed by customer',
                    time: placedAt,
                    icon: Clock,
                  },
                  {
                    key: 'packing',
                    label: 'Packed',
                    sub: 'Items picked & packed at dark store',
                    time: packedAt,
                    icon: PackageCheck,
                  },
                  {
                    key: 'rider_assigned',
                    label: 'Delivery Partner Assigned',
                    sub: order.rider ? `${order.rider.name} (${order.rider.phone})` : 'Awaiting rider assignment',
                    time: riderAssignedAt,
                    icon: UserCheck,
                  },
                  {
                    key: 'out_for_delivery',
                    label: 'Out for Delivery',
                    sub: order.rider ? `${order.rider.name} left the store` : 'Rider dispatched',
                    time: outForDeliveryAt,
                    icon: Truck,
                  },
                  ...(cancelledAt
                    ? [
                        {
                          key: 'cancelled',
                          label: 'Cancelled',
                          sub: order.cancelReason || 'Order cancelled',
                          time: cancelledAt,
                          icon: XCircle,
                          isCancelled: true,
                        },
                      ]
                    : [
                        {
                          key: 'delivered',
                          label: 'Delivered',
                          sub: 'Handed over to customer',
                          time: deliveredAt,
                          icon: CheckCircle2,
                        },
                      ]),
                ];

                return (
                  <Card padding="md" className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold">Fulfillment &amp; Delivery Timeline</h3>
                      <StatusPill tone={order.status === 'delivered' ? 'green' : order.status === 'cancelled' ? 'red' : 'amber'}>
                        {order.status.replace(/_/g, ' ')}
                      </StatusPill>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                      {milestones.map((m) => {
                        const Icon = m.icon;
                        const done = Boolean(m.time);
                        const elapsed = m.key !== 'placed' ? formatElapsed(placedAt, m.time) : null;
                        return (
                          <div
                            key={m.key}
                            className={`rounded-xl border p-3 text-xs ${
                              m.isCancelled
                                ? 'border-red-200 bg-red-50/70'
                                : done
                                  ? 'border-[#b7ceb9] bg-[#f3faf4]'
                                  : 'border-[var(--border)] bg-[var(--surface-soft)] opacity-75'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span
                                className={`inline-flex h-6 w-6 items-center justify-center rounded-full ${
                                  m.isCancelled
                                    ? 'bg-red-100 text-red-700'
                                    : done
                                      ? 'bg-[#0c831f] text-white'
                                      : 'bg-gray-200 text-gray-500'
                                }`}
                              >
                                <Icon className="h-3.5 w-3.5" />
                              </span>
                              {elapsed ? (
                                <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[var(--muted-foreground)] border border-[var(--border)]">
                                  {elapsed}
                                </span>
                              ) : null}
                            </div>
                            <div className="mt-2 font-semibold text-[var(--foreground)]">{m.label}</div>
                            <div className="mt-0.5 text-[11px] text-[var(--muted)] line-clamp-2">{m.sub}</div>
                            <div className={`mt-2 text-[11px] font-medium ${m.isCancelled ? 'text-red-700' : done ? 'text-[#0c831f]' : 'text-[var(--muted)]'}`}>
                              {formatDateTime(m.time)}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {chronologicalHistory.length > 0 ? (
                      <div className="border-t border-[var(--divider)] pt-3">
                        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                          Activity Log ({chronologicalHistory.length})
                        </div>
                        <div className="space-y-2">
                          {chronologicalHistory.map((h) => (
                            <div key={h.id} className="flex items-start justify-between gap-3 rounded-lg bg-[var(--surface-soft)] px-3 py-2 text-xs">
                              <div className="flex items-start gap-2">
                                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#0c831f]" />
                                <div>
                                  <span className="font-semibold capitalize">{h.status.replace(/_/g, ' ')}</span>
                                  {h.note ? <span className="text-[var(--muted-foreground)]"> — {h.note}</span> : null}
                                </div>
                              </div>
                              <span className="shrink-0 text-[11px] text-[var(--muted)]">{formatDateTime(h.createdAt)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </Card>
                );
              })()}
            </div>

            <div className="space-y-4">
              <Card padding="md" className="space-y-3">
                <h3 className="text-sm font-semibold">Fulfillment &amp; Refund</h3>
                <select
                  value={order.status}
                  disabled={busy}
                  onChange={(e) => void changeStatus(e.target.value as OrderStatus)}
                  className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm font-semibold"
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                  ))}
                </select>
                {order.payment?.status !== 'refunded' ? (
                  <Button type="button" variant="outline" className="w-full" disabled={busy} onClick={() => void issueRefund()}>
                    Refund ₹{order.totalAmount} to Wallet
                  </Button>
                ) : (
                  <StatusPill tone="amber">Payment Refunded</StatusPill>
                )}
              </Card>

              <Card padding="md" className="space-y-3">
                <h3 className="text-sm font-semibold">Delivery Partner Assignment</h3>
                {order.rider ? (
                  <p className="text-xs text-[#0c831f] font-medium">
                    Assigned: {order.rider.name} ({order.rider.phone})
                  </p>
                ) : (
                  <p className="text-xs text-[var(--muted)]">No delivery partner assigned yet.</p>
                )}
                <div className="flex gap-2">
                  <select
                    value={selectedRiderId}
                    onChange={(e) => setSelectedRiderId(e.target.value)}
                    className="h-9 flex-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-2.5 text-xs"
                  >
                    <option value="">Select rider...</option>
                    {riders.filter((r) => r.isActive).map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.status})
                      </option>
                    ))}
                  </select>
                  <Button type="button" size="sm" disabled={busy || !selectedRiderId} onClick={() => void assignSelectedRider()}>
                    Assign
                  </Button>
                </div>
              </Card>

              <Card padding="md" className="space-y-1.5 text-sm">
                <h3 className="font-semibold">Customer &amp; Delivery</h3>
                <p>{order.customer?.name || 'Customer'}</p>
                <p className="text-xs text-[var(--muted)]">{order.customer?.phone || order.customer?.email}</p>
                {order.address ? (
                  <p className="text-xs text-[var(--muted-foreground)] pt-1">
                    {order.address.label} — {order.address.fullAddress}{order.address.landmark ? `, ${order.address.landmark}` : ''}
                  </p>
                ) : null}
                {order.deliveryInstructions ? (
                  <p className="text-xs text-[var(--muted)] pt-1">
                    Note: {order.deliveryInstructions}
                  </p>
                ) : null}
                {order.estimatedDeliveryAt ? (
                  <p className="text-xs text-[var(--muted)]">
                    ETA: {formatDateTime(order.estimatedDeliveryAt)}
                  </p>
                ) : null}
                {order.payment ? (
                  <p className="text-xs text-[var(--muted-foreground)] pt-1 border-t border-[var(--divider)]">
                    Payment: <span className="font-semibold uppercase">{order.payment.method}</span> ({order.payment.status})
                    {order.payment.gatewayReference ? ` · ${order.payment.gatewayReference}` : ''}
                  </p>
                ) : null}
              </Card>

              {order.review ? (
                <Card padding="md" className="space-y-1.5 text-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Customer Rating</h3>
                    <span className="rounded bg-[#0c831f] px-2 py-0.5 text-xs font-bold text-white">
                      {order.review.rating} ★
                    </span>
                  </div>
                  <p className="text-xs font-medium">{order.review.title}</p>
                  {order.review.comment ? (
                    <p className="text-xs text-[var(--muted)]">{order.review.comment}</p>
                  ) : null}
                </Card>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </PermissionGate>
  );
}
