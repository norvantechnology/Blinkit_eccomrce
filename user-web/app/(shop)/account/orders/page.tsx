'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { ordersService, type Order } from '@/services/orders.service';
import { getApiErrorMessage } from '@/lib/auth';
import { formatMoney, formatOrderDate, orderListTitle } from '@/lib/checkout';
import '@/styles/blinkit-orders.css';

function OrderCardView({ order }: { order: Order }) {
  const thumbs = order.items.slice(0, 6);
  return (
    <Link href={`/account/orders/${order.id}`} className="bk-order-card">
      <span className="bk-order-card__header">
        <span
          className={`bk-order-card__status-ico${
            order.status === 'cancelled' || order.status === 'returned' ? ' is-bad' : ''
          }`}
          aria-hidden
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={
              order.status === 'cancelled' || order.status === 'returned'
                ? '/blinkit-parity/icons/account/order-cancel.svg'
                : '/blinkit-parity/icons/account/order-check.svg'
            }
            alt=""
            width={20}
            height={20}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src =
                '/blinkit-parity/icons/account/order-check.svg';
            }}
          />
        </span>
        <span className="bk-order-card__status-copy">
          <span className="bk-order-card__title">{orderListTitle(order)}</span>
          <span className="bk-order-card__meta">
            {formatMoney(order.totalAmount)} · {formatOrderDate(order.createdAt)}
            {order.orderNumber ? ` · #${order.orderNumber}` : ''}
          </span>
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="bk-order-card__chevron"
          src="/blinkit-parity/icons/account/chevron-right.svg"
          alt=""
          width={16}
          height={16}
          aria-hidden
        />
      </span>
      <div className="bk-order-card__items">
        {thumbs.map((item) => (
          <div key={item.id} className="bk-order-card__thumb" title={item.productName}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.imageUrl || ''}
              alt={item.productName}
              width={48}
              height={48}
              loading="lazy"
            />
          </div>
        ))}
      </div>
    </Link>
  );
}

export default function AccountOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await ordersService.list();
      setOrders(list);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load orders'));
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="bk-orders">
        <p className="bk-orders__loading">Loading orders…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bk-orders">
        <div className="bk-orders__empty">
          <h2>Couldn’t load orders</h2>
          <p>{error}</p>
          <button
            type="button"
            className="bk-order-detail__btn bk-order-detail__btn--primary"
            onClick={() => void load()}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!orders.length) {
    return (
      <div className="bk-orders">
        <div className="bk-orders__empty">
          <h2>No orders yet</h2>
          <p>Your Tapi Grocery orders will show up here.</p>
          <Link href="/">Start shopping</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bk-orders">
      <div className="bk-orders__list">
        {orders.map((order) => (
          <OrderCardView key={order.id} order={order} />
        ))}
      </div>
    </div>
  );
}
