'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useCartStore } from '@/store/cartStore';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import type { CartItem } from '@/services/cart.service';
import '@/styles/blinkit-catalog.css';

function CartLine({
  item,
  onSaveToggle,
  saveLabel,
}: {
  item: CartItem;
  onSaveToggle: () => void;
  saveLabel: string;
}) {
  const updateItem = useCartStore((s) => s.updateItem);
  const removeItem = useCartStore((s) => s.removeItem);

  return (
    <div className="bk-cart-item">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.product.imageUrl || ''} alt="" />
      <div>
        <p className="bk-cart-item__name">{item.product.name}</p>
        <p className="bk-cart-item__meta">{item.variant.weightOrSize}</p>
        <p className="bk-cart-item__price">₹{Math.round(item.lineTotal || item.unitPrice * item.quantity)}</p>
        <button type="button" className="bk-cart-item__link" onClick={onSaveToggle}>
          {saveLabel}
        </button>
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
  );
}

export default function CartPage() {
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const setLoginOpen = useUiStore((s) => s.setLoginOpen);
  const cart = useCartStore((s) => s.cart);
  const loading = useCartStore((s) => s.loading);
  const mutating = useCartStore((s) => s.mutating);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const saveForLater = useCartStore((s) => s.saveForLater);
  const applyCoupon = useCartStore((s) => s.applyCoupon);
  const removeCoupon = useCartStore((s) => s.removeCoupon);
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      setLoginOpen(true);
      return;
    }
    void fetchCart();
  }, [hydrated, user, fetchCart, setLoginOpen]);

  useEffect(() => {
    if (!cart?.couponCode) return;
    const id = window.setTimeout(() => setCouponInput(cart.couponCode || ''), 0);
    return () => window.clearTimeout(id);
  }, [cart?.couponCode]);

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
  const saved = cart?.savedForLater ?? [];
  const bill = cart?.bill;

  if (!items.length && !saved.length) {
    return (
      <div className="bk-cart-page">
        <div className="bk-cart-empty">
          <span className="bk-cdraw__empty-ico" aria-hidden>
            r
          </span>
          <h2>Your cart is empty</h2>
          <p>Add items from home to get started.</p>
          <Link href="/">Browse products</Link>
        </div>
      </div>
    );
  }

  const onApplyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) return;
    const err = await applyCoupon(code);
    setCouponMsg(err || `Applied ${code.toUpperCase()}`);
  };

  return (
    <div className="bk-cart-page">
      <h1 className="bk-cart-page__title">My Cart ({cart?.itemCount || items.length})</h1>

      {items.map((item) => (
        <CartLine
          key={item.id}
          item={item}
          saveLabel="Save for later"
          onSaveToggle={() => void saveForLater(item.id)}
        />
      ))}

      {items.length ? (
        <div className="bk-cart-coupon">
          <h2>Apply coupon</h2>
          <div className="bk-cart-coupon__row">
            <input
              value={couponInput}
              onChange={(e) => {
                setCouponInput(e.target.value.toUpperCase());
                setCouponMsg(null);
              }}
              placeholder="TAPI50 / SAVE10"
              disabled={mutating}
            />
            {cart?.couponCode ? (
              <button type="button" onClick={() => void removeCoupon()} disabled={mutating}>
                Remove
              </button>
            ) : (
              <button type="button" onClick={() => void onApplyCoupon()} disabled={mutating || !couponInput.trim()}>
                Apply
              </button>
            )}
          </div>
          {couponMsg || cart?.couponInvalidReason ? (
            <p className={`bk-cart-coupon__msg${cart?.couponInvalidReason && !bill?.discount ? ' is-warn' : ''}`}>
              {couponMsg || cart?.couponInvalidReason}
            </p>
          ) : null}
          <p className="bk-cart-coupon__hint">Try TAPI50 (₹50 off) or SAVE10 (10% off)</p>
        </div>
      ) : null}

      {bill && items.length ? (
        <div className="bk-cart-bill">
          <h2>Bill details</h2>
          <div className="bk-cart-bill__row">
            <span>Item total</span>
            <span>₹{Math.round(bill.itemTotal)}</span>
          </div>
          {bill.discount > 0 ? (
            <div className="bk-cart-bill__row is-discount">
              <span>Coupon discount{cart?.couponCode ? ` (${cart.couponCode})` : ''}</span>
              <span>−₹{Math.round(bill.discount)}</span>
            </div>
          ) : null}
          <div className="bk-cart-bill__row">
            <span>Delivery fee</span>
            <span>{bill.deliveryFee ? `₹${Math.round(bill.deliveryFee)}` : 'FREE'}</span>
          </div>
          {bill.handlingFee ? (
            <div className="bk-cart-bill__row">
              <span>Handling charge</span>
              <span>₹{Math.round(bill.handlingFee)}</span>
            </div>
          ) : null}
          {bill.smallOrderFee ? (
            <div className="bk-cart-bill__row">
              <span>Small cart charge</span>
              <span>₹{Math.round(bill.smallOrderFee)}</span>
            </div>
          ) : null}
          {bill.surgeCharge ? (
            <div className="bk-cart-bill__row">
              <span>High demand surge charge</span>
              <span>₹{Math.round(bill.surgeCharge)}</span>
            </div>
          ) : null}
          {bill.platformFee ? (
            <div className="bk-cart-bill__row">
              <span>Platform fee</span>
              <span>₹{Math.round(bill.platformFee)}</span>
            </div>
          ) : null}
          {bill.packagingFee ? (
            <div className="bk-cart-bill__row">
              <span>Packaging</span>
              <span>₹{Math.round(bill.packagingFee)}</span>
            </div>
          ) : null}
          {bill.taxAmount ? (
            <div className="bk-cart-bill__row">
              <span>Tax</span>
              <span>₹{Math.round(bill.taxAmount)}</span>
            </div>
          ) : null}
          <div className="bk-cart-bill__row is-total">
            <span>Grand total</span>
            <span>₹{Math.round(bill.grandTotal)}</span>
          </div>
        </div>
      ) : null}

      {items.length ? (
        <Link href="/checkout" className="bk-cart-checkout">
          <div className="bk-cart-checkout__left">
            Proceed to checkout · {items.length} item{items.length === 1 ? '' : 's'}
          </div>
          <div className="bk-cart-checkout__right">₹{Math.round(bill?.grandTotal || 0)}</div>
        </Link>
      ) : null}

      {saved.length ? (
        <section className="bk-cart-saved">
          <h2>Saved for later ({saved.length})</h2>
          {saved.map((item) => (
            <CartLine
              key={item.id}
              item={item}
              saveLabel="Move to cart"
              onSaveToggle={() => void saveForLater(item.id)}
            />
          ))}
        </section>
      ) : null}
    </div>
  );
}
