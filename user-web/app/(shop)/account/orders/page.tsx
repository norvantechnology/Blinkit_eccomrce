'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { ordersService, type Order } from '@/services/orders.service';
import { getApiErrorMessage } from '@/lib/auth';
import { formatMoney, orderListTitle } from '@/lib/checkout';
import { DUMMY_ORDERS } from '@/lib/dummy-orders';

function formatBlinkitOrderDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const datePart = d
    .toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
    .replace('Sept', 'Sep');
  const timePart = d
    .toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })
    .toLowerCase();
  return `${datePart}, ${timePart}`;
}
import '@/styles/blinkit-orders.css';

function OrderCardView({ order }: { order: Order }) {
  const thumbs = order.items.slice(0, 6);
  const isBad = order.status === 'cancelled' || order.status === 'returned';
  const content = (
    <>
      <span className="bk-order-card__header">
        <span
          className={`bk-order-card__status-ico${isBad ? ' is-bad' : ''}`}
          aria-hidden
        >
          {isBad ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M18 6L6 18M6 6l12 12"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              className="bk-order-card__status-img"
              src="https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/icons/account/my_orders_order_delivered_v3.png"
              alt=""
              width={40}
              height={40}
            />
          )}
        </span>
        <span className="bk-order-card__status-copy">
          <span className="bk-order-card__title">{orderListTitle(order)}</span>
          <span className="bk-order-card__meta">
            {formatMoney(order.totalAmount)} • {formatBlinkitOrderDate(order.createdAt)}
          </span>
        </span>
        <span className="bk-order-card__arrow-wrap" aria-hidden>
          <svg
            className="bk-order-card__chevron"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
          >
            <path
              d="M5 12h14M13 6l6 6-6 6"
              stroke="#1f1f1f"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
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
    </>
  );

  return (
    <Link href={`/account/orders/${order.id}`} className="bk-order-card">
      {content}
    </Link>
  );
}

export default function AccountOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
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
    let active = true;
    ordersService
      .list()
      .then((list) => {
        if (!active) return;
        setError('');
        setOrders(list);
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Could not load orders'));
        setOrders([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="bk-orders__wrap">
        <div className="bk-orders__wrap2">
          <div className="bk-orders">
            <p className="bk-orders__loading">Loading orders…</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bk-orders__wrap">
        <div className="bk-orders__wrap2">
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
        </div>
      </div>
    );
  }

  const displayOrders = orders.length ? orders : DUMMY_ORDERS;

  return (
    <div className="bk-orders__wrap">
      <div className="bk-orders__wrap2">
        <div className="bk-orders">
          <div className="bk-orders__list">
            {displayOrders.map((order) => (
              <OrderCardView key={order.id} order={order} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
