'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ordersService,
  type Order,
  type OrderTrack,
} from '@/services/orders.service';
import { useCartStore } from '@/store/cartStore';
import { getApiErrorMessage } from '@/lib/auth';
import {
  ORDER_TIMELINE,
  billRows,
  canCancelOrder,
  formatMoney,
  formatOrderDate,
  orderListTitle,
  paymentMethodLabel,
  statusLabel,
  timelineStepState,
} from '@/lib/checkout';
import '@/styles/blinkit-orders.css';

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = String(params.id || '');
  const fetchCart = useCartStore((s) => s.fetchCart);

  const [order, setOrder] = useState<Order | null>(null);
  const [track, setTrack] = useState<OrderTrack | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    setError('');
    try {
      const [detail, tracking] = await Promise.all([
        ordersService.get(orderId),
        ordersService.track(orderId).catch(() => null),
      ]);
      setOrder(detail);
      setTrack(tracking);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load order'));
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!orderId) return;
    let leave = () => undefined as void;
    void import('@/lib/order-socket').then(({ joinOrderRoom }) => {
      leave = joinOrderRoom(orderId, (payload) => {
        const raw = payload as Record<string, unknown>;
        if (!raw || typeof raw !== 'object') return;
        // Live status push from Socket.IO order room
        setOrder((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            status: (raw.status as Order['status']) || prev.status,
            estimatedDeliveryAt:
              (raw.estimatedDeliveryAt as string) || prev.estimatedDeliveryAt,
            deliveredAt: (raw.deliveredAt as string) || prev.deliveredAt,
            cancelledAt: (raw.cancelledAt as string) || prev.cancelledAt,
            paymentStatus:
              ((raw.payment as { status?: string } | undefined)?.status as string) ||
              (raw.paymentStatus as string) ||
              prev.paymentStatus,
          };
        });
        void ordersService.track(orderId).then(setTrack).catch(() => undefined);
      });
    });
    return () => {
      leave();
    };
  }, [orderId]);

  const historyByStatus = useMemo(() => {
    const map = new Map<string, string>();
    for (const h of order?.history || []) {
      if (h.createdAt) map.set(h.status, h.createdAt);
    }
    return map;
  }, [order?.history]);

  const onCancel = async () => {
    if (!order) return;
    setBusy(true);
    setError('');
    try {
      const updated = await ordersService.cancel(order.id, cancelReason.trim() || undefined);
      setOrder(updated);
      setCancelOpen(false);
      setCancelReason('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not cancel order'));
    } finally {
      setBusy(false);
    }
  };

  const onReorder = async () => {
    if (!order) return;
    setBusy(true);
    setError('');
    try {
      await ordersService.reorder(order.id);
      await fetchCart();
      router.push('/cart');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not reorder'));
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="bk-order-detail">
        <p className="bk-order-detail__loading">Loading order…</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bk-order-detail">
        <Link href="/account/orders" className="bk-order-detail__back">
          ← Back to orders
        </Link>
        <div className="bk-orders__empty">
          <h2>Order not found</h2>
          <p>{error || 'This order may have been removed.'}</p>
        </div>
      </div>
    );
  }

  const status = track?.status || order.status;
  const etaMinutes = track?.etaMinutes;
  const showTrack =
    status !== 'delivered' && status !== 'cancelled' && status !== 'returned';
  const rows = billRows(order.bill, { walletApplied: order.walletAmountUsed });

  return (
    <div className="bk-order-detail">
      <Link href="/account/orders" className="bk-order-detail__back">
        ← Back to orders
      </Link>

      {error ? <p className="bk-order-detail__error">{error}</p> : null}

      <section className="bk-order-detail__card">
        <h1 className="bk-order-detail__status">{orderListTitle({ ...order, status })}</h1>
        <p className="bk-order-detail__meta">
          Order <strong>#{order.orderNumber}</strong> · {formatOrderDate(order.createdAt)} ·{' '}
          {formatMoney(order.totalAmount)}
        </p>
        <p className="bk-order-detail__meta" style={{ marginTop: 4 }}>
          Payment: {paymentMethodLabel(order.paymentMethod)}
          {order.paymentStatus ? ` · ${order.paymentStatus}` : ''}
        </p>
      </section>

      {showTrack ? (
        <section className="bk-order-detail__card" aria-label="Live tracking">
          <div className="bk-order-track">
            <div className="bk-order-track__grid" aria-hidden />
            <div className="bk-order-track__pin" aria-hidden>
              TG
            </div>
            <div className="bk-order-track__eta">
              <p className="bk-order-track__eta-title">
                {etaMinutes != null
                  ? `Arriving in ${etaMinutes} mins`
                  : statusLabel(status)}
              </p>
              <p className="bk-order-track__eta-sub">
                {track?.rider
                  ? `Rider ${track.rider.name}${track.rider.phone ? ` · ${track.rider.phone}` : ''}`
                  : 'Live map connects when rider is assigned (stub map for now)'}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      <section className="bk-order-detail__card" aria-labelledby="od-timeline">
        <h2 id="od-timeline" className="bk-order-detail__section-title" style={{ marginBottom: 12 }}>
          Order status
        </h2>
        {status === 'cancelled' || status === 'returned' ? (
          <p className="bk-order-detail__meta" style={{ marginBottom: 12 }}>
            {statusLabel(status)}
            {order.cancelReason ? ` — ${order.cancelReason}` : ''}
            {order.cancelledAt ? ` · ${formatOrderDate(order.cancelledAt)}` : ''}
          </p>
        ) : null}
        <ol className="bk-order-timeline">
          {ORDER_TIMELINE.map((step) => {
            const state = timelineStepState(step, status);
            const at = historyByStatus.get(step);
            return (
              <li key={step} className={`bk-order-timeline__item is-${state}`}>
                <span className="bk-order-timeline__dot" aria-hidden />
                <div>
                  <span className="bk-order-timeline__label">{statusLabel(step)}</span>
                  {at ? (
                    <span className="bk-order-timeline__time">
                      {new Date(at).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {order.address ? (
        <section className="bk-order-detail__card">
          <h2 className="bk-order-detail__section-title" style={{ marginBottom: 8 }}>
            Delivering to
          </h2>
          <p className="bk-order-detail__item-name" style={{ textTransform: 'capitalize' }}>
            {order.address.label}
          </p>
          <p className="bk-order-detail__meta">{order.address.fullAddress}</p>
          {order.deliveryInstructions ? (
            <p className="bk-order-detail__meta" style={{ marginTop: 6 }}>
              Note: {order.deliveryInstructions}
            </p>
          ) : null}
        </section>
      ) : null}

      <section className="bk-order-detail__card">
        <h2 className="bk-order-detail__section-title" style={{ marginBottom: 8 }}>
          Items ({order.items.length})
        </h2>
        {order.items.map((item) => (
          <div key={item.id} className="bk-order-detail__item">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="bk-order-detail__item-img"
              src={item.imageUrl || ''}
              alt=""
              width={52}
              height={52}
            />
            <div>
              <p className="bk-order-detail__item-name">{item.productName}</p>
              <p className="bk-order-detail__item-meta">
                Qty {item.quantity}
                {item.weightOrSize ? ` · ${item.weightOrSize}` : ''}
              </p>
            </div>
            <span className="bk-order-detail__item-price">{formatMoney(item.totalPrice)}</span>
          </div>
        ))}
      </section>

      <section className="bk-order-detail__card">
        <h2 className="bk-order-detail__section-title" style={{ marginBottom: 8 }}>
          Bill details
        </h2>
        {rows.map((row) => (
          <div
            key={row.label}
            className={`bk-order-detail__bill-row${row.muted ? ' is-muted' : ''}${
              row.total ? ' is-total' : ''
            }`}
          >
            <span>{row.label}</span>
            <span>{row.value}</span>
          </div>
        ))}
      </section>

      <section className="bk-order-detail__card">
        <div className="bk-order-detail__actions">
          <button
            type="button"
            className="bk-order-detail__btn bk-order-detail__btn--primary"
            disabled={busy}
            onClick={() => void onReorder()}
          >
            Reorder
          </button>
          {canCancelOrder(status) ? (
            <button
              type="button"
              className="bk-order-detail__btn bk-order-detail__btn--danger"
              disabled={busy}
              onClick={() => setCancelOpen((v) => !v)}
            >
              Cancel order
            </button>
          ) : null}
          <Link href="/account/orders" className="bk-order-detail__btn bk-order-detail__btn--ghost">
            All orders
          </Link>
        </div>

        {cancelOpen ? (
          <div className="bk-order-detail__cancel-box">
            <input
              className="bk-order-detail__cancel-input"
              placeholder="Reason (optional)"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
            <div className="bk-order-detail__actions">
              <button
                type="button"
                className="bk-order-detail__btn bk-order-detail__btn--danger"
                disabled={busy}
                onClick={() => void onCancel()}
              >
                {busy ? 'Cancelling…' : 'Confirm cancel'}
              </button>
              <button
                type="button"
                className="bk-order-detail__btn bk-order-detail__btn--ghost"
                disabled={busy}
                onClick={() => setCancelOpen(false)}
              >
                Keep order
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
