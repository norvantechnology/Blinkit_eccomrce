'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useCartStore } from '@/store/cartStore';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import '@/styles/blinkit-catalog.css';

export default function CartPage() {
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const setLoginOpen = useUiStore((s) => s.setLoginOpen);
  const cart = useCartStore((s) => s.cart);
  const loading = useCartStore((s) => s.loading);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const updateItem = useCartStore((s) => s.updateItem);
  const removeItem = useCartStore((s) => s.removeItem);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      setLoginOpen(true);
      return;
    }
    void fetchCart();
  }, [hydrated, user, fetchCart, setLoginOpen]);

  if (!hydrated || loading) {
    return (
      <div className="bk-cart-page">
        <p className="bk-plp__loading">Loading cart…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bk-cart-page">
        <div className="bk-cart-empty">
          <h2>Login to view your cart</h2>
          <p>Your cart is saved to your account.</p>
          <button type="button" className="bk-pdp__add" onClick={() => setLoginOpen(true)}>
            Login
          </button>
        </div>
      </div>
    );
  }

  const items = cart?.items ?? [];
  const bill = cart?.bill;

  if (!items.length) {
    return (
      <div className="bk-cart-page">
        <div className="bk-cart-empty">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/blinkit-parity/icons/cart.svg" alt="" width={72} height={72} />
          <h2>Your cart is empty</h2>
          <p>Add items from home to get started.</p>
          <Link href="/">Browse products</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bk-cart-page">
      <h1 className="bk-cart-page__title">My Cart ({cart?.itemCount || items.length})</h1>

      {items.map((item) => (
        <div key={item.id} className="bk-cart-item">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.product.imageUrl || ''} alt="" />
          <div>
            <p className="bk-cart-item__name">{item.product.name}</p>
            <p className="bk-cart-item__meta">{item.variant.weightOrSize}</p>
            <p className="bk-cart-item__price">₹{Math.round(item.lineTotal)}</p>
          </div>
          <div className="bk-pcard__stepper" role="group" aria-label="Quantity">
            <button
              type="button"
              className="bk-pcard__step"
              aria-label="Decrease"
              onClick={() => {
                if (item.quantity <= 1) void removeItem(item.id);
                else void updateItem(item.id, item.quantity - 1);
              }}
            >
              −
            </button>
            <span className="bk-pcard__qty">{item.quantity}</span>
            <button
              type="button"
              className="bk-pcard__step"
              aria-label="Increase"
              onClick={() => void updateItem(item.id, item.quantity + 1)}
            >
              +
            </button>
          </div>
        </div>
      ))}

      {bill ? (
        <div className="bk-cart-bill">
          <h2>Bill details</h2>
          <div className="bk-cart-bill__row">
            <span>Item total</span>
            <span>₹{Math.round(bill.itemTotal)}</span>
          </div>
          <div className="bk-cart-bill__row">
            <span>Delivery fee</span>
            <span>{bill.deliveryFee ? `₹${Math.round(bill.deliveryFee)}` : 'FREE'}</span>
          </div>
          {bill.handlingFee ? (
            <div className="bk-cart-bill__row">
              <span>Handling</span>
              <span>₹{Math.round(bill.handlingFee)}</span>
            </div>
          ) : null}
          {bill.packagingFee ? (
            <div className="bk-cart-bill__row">
              <span>Packaging</span>
              <span>₹{Math.round(bill.packagingFee)}</span>
            </div>
          ) : null}
          {bill.smallOrderFee ? (
            <div className="bk-cart-bill__row">
              <span>Small order fee</span>
              <span>₹{Math.round(bill.smallOrderFee)}</span>
            </div>
          ) : null}
          <div className="bk-cart-bill__row is-total">
            <span>Grand total</span>
            <span>₹{Math.round(bill.grandTotal)}</span>
          </div>
        </div>
      ) : null}

      <Link href="/checkout" className="bk-cart-checkout">
        <div className="bk-cart-checkout__left">
          Proceed to checkout · {items.length} item{items.length === 1 ? '' : 's'}
        </div>
        <div className="bk-cart-checkout__right">₹{Math.round(bill?.grandTotal || 0)}</div>
      </Link>
    </div>
  );
}
