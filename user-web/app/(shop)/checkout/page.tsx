'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { addressesService, type Address } from '@/services/addresses.service';
import { checkoutService, type CheckoutSummary } from '@/services/checkout.service';
import { ordersService, type PaymentMethod } from '@/services/orders.service';
import { paymentsService } from '@/services/payments.service';
import { walletService } from '@/services/wallet.service';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';
import { useUiStore } from '@/store/uiStore';
import { getApiErrorMessage } from '@/lib/auth';
import {
  PAYMENT_METHODS,
  billRows,
  formatMoney,
} from '@/lib/checkout';
import '@/styles/blinkit-checkout.css';

const ADDR_ICON = {
  home: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=90/layout-engine/v2/2025-02/address_home_icon_v5/address_home_icon_v5_light.png',
  work: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=90/layout-engine/v2/2025-02/address_work_icon_v5/address_work_icon_v5_light.png',
  other: '/blinkit-parity/icons/account/address.svg',
} as const;

function addrIcon(label: Address['label']) {
  if (label === 'home') return ADDR_ICON.home;
  if (label === 'work') return ADDR_ICON.work;
  return ADDR_ICON.other;
}

export default function CheckoutPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const setLoginOpen = useUiStore((s) => s.setLoginOpen);
  const cart = useCartStore((s) => s.cart);
  const cartLoading = useCartStore((s) => s.loading);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const resetCart = useCartStore((s) => s.reset);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState<string>('');
  const [pickingAddress, setPickingAddress] = useState(false);
  const [instructions, setInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [couponInput, setCouponInput] = useState('');
  const [couponCode, setCouponCode] = useState<string | undefined>();
  const [walletBalance, setWalletBalance] = useState(0);
  const [useWallet, setUseWallet] = useState(false);
  const [summary, setSummary] = useState<CheckoutSummary | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [bootLoading, setBootLoading] = useState(true);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      setLoginOpen(true);
      setBootLoading(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      setBootLoading(true);
      try {
        await fetchCart();
        const [addrs, wallet] = await Promise.all([
          addressesService.list().catch(() => [] as Address[]),
          walletService.get().catch(() => ({ id: null, balance: 0, currency: 'INR' })),
        ]);
        if (cancelled) return;
        setAddresses(addrs);
        const preferred = addrs.find((a) => a.isDefault) || addrs[0];
        if (preferred) setAddressId(preferred.id);
        setWalletBalance(wallet.balance);
      } finally {
        if (!cancelled) setBootLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, user, fetchCart, setLoginOpen]);

  const walletAmount = useMemo(() => {
    if (!useWallet || walletBalance <= 0) return 0;
    const base = summary?.bill.grandTotal ?? cart?.bill.grandTotal ?? 0;
    return Math.min(walletBalance, base);
  }, [useWallet, walletBalance, summary, cart]);

  useEffect(() => {
    if (!user || bootLoading) return;
    if (!cart?.items.length) return;

    let cancelled = false;
    const run = async () => {
      setLoadingSummary(true);
      const appliedWallet = useWallet
        ? Math.min(walletBalance, cart.bill.grandTotal)
        : 0;
      try {
        const next = await checkoutService.summary({
          addressId: addressId || undefined,
          couponCode,
          walletAmount: appliedWallet || undefined,
        });
        if (!cancelled) {
          setSummary(next);
          setError('');
        }
      } catch (err) {
        if (cancelled) return;
        setSummary({
          bill: cart.bill,
          itemCount: cart.itemCount,
          couponCode: couponCode || null,
          couponDiscount: cart.bill.discount,
          walletApplied: appliedWallet,
          payableTotal: Math.max(0, cart.bill.grandTotal - appliedWallet),
          currency: cart.bill.currency,
        });
        const msg = getApiErrorMessage(err, 'Could not refresh bill');
        if (couponCode) setError(msg);
      } finally {
        if (!cancelled) setLoadingSummary(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [
    user,
    bootLoading,
    cart,
    addressId,
    couponCode,
    useWallet,
    walletBalance,
  ]);

  const selectedAddress = addresses.find((a) => a.id === addressId) || null;
  const items = cart?.items ?? [];
  const bill = summary?.bill ?? cart?.bill;
  const payable =
    summary?.payableTotal ??
    Math.max(0, (bill?.grandTotal || 0) - (summary?.walletApplied || walletAmount || 0));

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponCode(code);
  };

  const placeOrder = async () => {
    if (!addressId) {
      setError('Please select a delivery address');
      return;
    }
    if (!items.length) {
      setError('Your cart is empty');
      return;
    }
    setPlacing(true);
    setError('');
    try {
      const order = await ordersService.place({
        addressId,
        paymentMethod,
        couponCode,
        walletAmount: useWallet && walletAmount > 0 ? walletAmount : undefined,
        deliveryInstructions: instructions.trim() || undefined,
      });

      // COD/wallet already marked success on place; UPI/card stubs: initiate → verify
      if (paymentMethod !== 'cod' && paymentMethod !== 'wallet') {
        try {
          const initiated = await paymentsService.initiate(order.id, paymentMethod);
          await paymentsService.verify(
            order.id,
            initiated.payment.gatewayReference || undefined,
          );
        } catch {
          await paymentsService.verify(order.id).catch(() => undefined);
        }
      }

      // Backend clears cart on place; refresh local store
      try {
        await fetchCart();
      } catch {
        resetCart();
      }

      router.replace(`/account/orders/${order.id}`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not place order'));
      setPlacing(false);
    }
  };

  if (!hydrated || bootLoading || cartLoading) {
    return (
      <div className="bk-checkout__loading">
        <p>Loading checkout…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bk-checkout__gate">
        <h2>Login to checkout</h2>
        <p>Sign in to place your Tapi Grocery order.</p>
        <button type="button" className="bk-checkout__gate-btn" onClick={() => setLoginOpen(true)}>
          Login
        </button>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="bk-checkout__gate">
        <h2>Your cart is empty</h2>
        <p>Add items before checking out.</p>
        <Link href="/" className="bk-checkout__gate-btn" style={{ display: 'inline-block' }}>
          Browse products
        </Link>
      </div>
    );
  }

  const rows = bill
    ? billRows(bill, { walletApplied: summary?.walletApplied || walletAmount || 0 })
    : [];

  return (
    <div className="bk-checkout">
      <h1 className="bk-checkout__title">Checkout</h1>

      <div className="bk-checkout__main">
        {error ? <p className="bk-checkout__error">{error}</p> : null}

        <section className="bk-checkout__section" aria-labelledby="ck-address">
          <div className="bk-checkout__section-head">
            <h2 id="ck-address" className="bk-checkout__section-title">
              Delivery address
            </h2>
            {addresses.length ? (
              <button
                type="button"
                className="bk-checkout__link"
                onClick={() => setPickingAddress((v) => !v)}
              >
                {pickingAddress ? 'Done' : 'Change'}
              </button>
            ) : (
              <Link href="/account/addresses?add=1" className="bk-checkout__link">
                Add address
              </Link>
            )}
          </div>

          {!addresses.length ? (
            <p className="bk-checkout__empty">Add an address to continue.</p>
          ) : pickingAddress ? (
            <div className="bk-checkout__addr-list" role="radiogroup" aria-label="Addresses">
              {addresses.map((addr) => (
                <button
                  key={addr.id}
                  type="button"
                  className={`bk-checkout__addr-option${addressId === addr.id ? ' is-active' : ''}`}
                  onClick={() => {
                    setAddressId(addr.id);
                    setPickingAddress(false);
                  }}
                >
                  <input
                    type="radio"
                    name="address"
                    checked={addressId === addr.id}
                    onChange={() => setAddressId(addr.id)}
                    tabIndex={-1}
                  />
                  <span>
                    <span className="bk-checkout__addr-label">{addr.label}</span>
                    <span className="bk-checkout__addr-text" style={{ display: 'block' }}>
                      {addr.fullAddress}
                    </span>
                  </span>
                </button>
              ))}
              <Link href="/account/addresses?add=1" className="bk-checkout__link">
                + Add new address
              </Link>
            </div>
          ) : selectedAddress ? (
            <div className="bk-checkout__addr">
              <div className="bk-checkout__addr-icon">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={addrIcon(selectedAddress.label)} alt="" width={28} height={28} />
              </div>
              <div>
                <p className="bk-checkout__addr-label">{selectedAddress.label}</p>
                <p className="bk-checkout__addr-text">{selectedAddress.fullAddress}</p>
                {selectedAddress.landmark ? (
                  <p className="bk-checkout__addr-text">Landmark: {selectedAddress.landmark}</p>
                ) : null}
              </div>
            </div>
          ) : null}
        </section>

        <section className="bk-checkout__section" aria-labelledby="ck-instructions">
          <h2 id="ck-instructions" className="bk-checkout__section-title">
            Delivery instructions
          </h2>
          <textarea
            className="bk-checkout__instructions"
            placeholder="e.g. Leave at the door, call on arrival…"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            maxLength={240}
          />
        </section>

        <section className="bk-checkout__section" aria-labelledby="ck-pay">
          <h2 id="ck-pay" className="bk-checkout__section-title">
            Payment method
          </h2>
          <div className="bk-checkout__pay-list" role="radiogroup" aria-label="Payment methods">
            {PAYMENT_METHODS.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`bk-checkout__pay-option${paymentMethod === m.id ? ' is-active' : ''}${
                  m.stub ? ' is-stub' : ''
                }`}
                onClick={() => setPaymentMethod(m.id)}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === m.id}
                  onChange={() => setPaymentMethod(m.id)}
                  tabIndex={-1}
                />
                <span className="bk-checkout__pay-copy">
                  <span className="bk-checkout__pay-label">{m.label}</span>
                  <span className="bk-checkout__pay-hint">{m.hint}</span>
                </span>
                {m.primary ? <span className="bk-checkout__pay-badge">Recommended</span> : null}
                {m.stub ? <span className="bk-checkout__pay-badge">Stub</span> : null}
              </button>
            ))}
          </div>
        </section>

        <section className="bk-checkout__section" aria-labelledby="ck-coupon">
          <h2 id="ck-coupon" className="bk-checkout__section-title">
            Coupon
          </h2>
          <div className="bk-checkout__coupon-row">
            <input
              className="bk-checkout__coupon-input"
              placeholder="Enter coupon code"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void applyCoupon();
                }
              }}
            />
            <button
              type="button"
              className="bk-checkout__coupon-btn"
              disabled={!couponInput.trim() || loadingSummary}
              onClick={() => void applyCoupon()}
            >
              Apply
            </button>
          </div>
          {couponCode ? (
            <p className="bk-checkout__addr-text" style={{ marginTop: 8 }}>
              Applied: <strong>{couponCode}</strong>{' '}
              <button
                type="button"
                className="bk-checkout__link"
                onClick={() => {
                  setCouponCode(undefined);
                  setCouponInput('');
                }}
              >
                Remove
              </button>
            </p>
          ) : null}
        </section>

        {walletBalance > 0 ? (
          <section className="bk-checkout__section">
            <div className="bk-checkout__wallet">
              <label>
                <input
                  type="checkbox"
                  checked={useWallet}
                  onChange={(e) => setUseWallet(e.target.checked)}
                />
                Use Tapi Wallet
              </label>
              <span>Balance {formatMoney(walletBalance)}</span>
            </div>
          </section>
        ) : null}
      </div>

      <aside className="bk-checkout__aside">
        <section className="bk-checkout__section">
          <h2 className="bk-checkout__section-title">
            Items ({cart?.itemCount || items.length})
          </h2>
          <div className="bk-checkout__items-preview">
            {items.map((item) => (
              <div key={item.id} className="bk-checkout__thumb" title={item.product.name}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.product.imageUrl || ''} alt="" width={40} height={40} />
              </div>
            ))}
          </div>
          <Link href="/cart" className="bk-checkout__link" style={{ display: 'inline-block', marginTop: 10 }}>
            Edit cart
          </Link>
        </section>

        {bill ? (
          <section className="bk-checkout__section bk-checkout__bill">
            <h2>Bill details</h2>
            {rows.map((row) => (
              <div
                key={row.label}
                className={`bk-checkout__bill-row${row.muted ? ' is-muted' : ''}${
                  row.total ? ' is-total' : ''
                }`}
              >
                <span>{row.label}</span>
                <span>{row.value}</span>
              </div>
            ))}
          </section>
        ) : null}

        <div className="bk-checkout__sticky">
          <button
            type="button"
            className="bk-checkout__place"
            disabled={placing || !addressId || !items.length}
            onClick={() => void placeOrder()}
          >
            <span className="bk-checkout__place-left">
              <span className="bk-checkout__place-label">
                {placing ? 'Placing order…' : 'Place order'}
              </span>
              <span className="bk-checkout__place-sub">
                {PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.label || 'Pay'}
              </span>
            </span>
            <span className="bk-checkout__place-right">{formatMoney(payable)}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
