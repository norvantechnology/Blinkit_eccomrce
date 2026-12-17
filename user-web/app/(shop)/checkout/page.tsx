'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { addressesService, type Address } from '@/services/addresses.service';
import { checkoutService, type CheckoutSummary } from '@/services/checkout.service';
import { ordersService, type PaymentMethod } from '@/services/orders.service';
import { paymentsService } from '@/services/payments.service';
import { walletService } from '@/services/wallet.service';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';
import { useUiStore } from '@/store/uiStore';
import { getApiErrorMessage } from '@/lib/auth';
import '@/styles/blinkit-checkout.css';

type AccordionKey = 'wallets' | 'card' | 'netbanking' | 'upi' | 'upi_new' | 'cod' | 'paylater';

const CHECKOUT_ADDRESS_KEY = 'bk_checkout_address';

const ACCORDION_ITEMS: Array<{
  key: AccordionKey;
  label: string;
  method: PaymentMethod;
  mobileOnly?: boolean;
}> = [
  { key: 'wallets', label: 'Wallets', method: 'wallet' },
  { key: 'card', label: 'Add credit or debit cards', method: 'card' },
  { key: 'netbanking', label: 'Netbanking', method: 'netbanking' },
  { key: 'upi', label: 'UPI', method: 'upi' },
  { key: 'upi_new', label: 'Add new UPI ID', method: 'upi', mobileOnly: true },
  { key: 'cod', label: 'Cash', method: 'cod' },
  { key: 'paylater', label: 'Pay Later', method: 'wallet' },
];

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
  const [openSection, setOpenSection] = useState<AccordionKey | null>(null);
  const [selectedKey, setSelectedKey] = useState<AccordionKey | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [upiId, setUpiId] = useState('shopper@upi');
  const [cardNumber, setCardNumber] = useState('');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [walletBalance, setWalletBalance] = useState(0);
  const [useWallet, setUseWallet] = useState(false);
  const [summary, setSummary] = useState<CheckoutSummary | null>(null);
  const [showAllItems, setShowAllItems] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [bootLoading, setBootLoading] = useState(true);
  const [paymentReady, setPaymentReady] = useState(false);

  useEffect(() => {
    if (bootLoading) return;
    const id = window.setTimeout(() => setPaymentReady(true), 450);
    return () => window.clearTimeout(id);
  }, [bootLoading]);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      const id = window.setTimeout(() => {
        setLoginOpen(true);
        setBootLoading(false);
      }, 0);
      return () => window.clearTimeout(id);
    }
    let cancelled = false;
    void (async () => {
      try {
        await fetchCart();
        const [addrs, wallet] = await Promise.all([
          addressesService.list().catch(() => [] as Address[]),
          walletService.get().catch(() => ({ id: null, balance: 0, currency: 'INR' })),
        ]);
        if (cancelled) return;
        setAddresses(addrs);

        let savedId = '';
        if (typeof window !== 'undefined') {
          try {
            const raw = window.localStorage.getItem(CHECKOUT_ADDRESS_KEY);
            if (raw) {
              const parsed = JSON.parse(raw) as Partial<Address>;
              if (parsed?.id && addrs.some((a) => a.id === parsed.id)) {
                savedId = parsed.id;
              }
            }
          } catch {
            /* ignore */
          }
        }
        const preferred = (savedId ? addrs.find((a) => a.id === savedId) : null) || addrs.find((a) => a.isDefault) || addrs[0];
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
    void (async () => {
      const appliedWallet = useWallet ? Math.min(walletBalance, cart.bill.grandTotal) : 0;
      try {
        const next = await checkoutService.summary({
          addressId: addressId || undefined,
          walletAmount: appliedWallet || undefined,
        });
        if (!cancelled) {
          setSummary(next);
          setError('');
        }
      } catch {
        if (cancelled) return;
        setSummary({
          bill: cart.bill,
          itemCount: cart.itemCount,
          couponCode: null,
          couponDiscount: cart.bill.discount,
          walletApplied: appliedWallet,
          payableTotal: Math.max(0, cart.bill.grandTotal - appliedWallet),
          currency: cart.bill.currency,
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, bootLoading, cart, addressId, useWallet, walletBalance]);

  const selectedAddress = addresses.find((a) => a.id === addressId) || null;
  const items = cart?.items ?? [];
  const itemCount = cart?.itemCount || items.reduce((n, i) => n + i.quantity, 0);
  const visibleItems = showAllItems ? items : items.slice(0, 4);
  const payableTotal = summary?.bill.grandTotal ?? cart?.bill.grandTotal ?? 0;
  const codDisabled = payableTotal > 2000;
  const isPayReady = Boolean(selectedKey) && !(selectedKey === 'cod' && codDisabled) && !placing;

  const handleToggleSection = (item: (typeof ACCORDION_ITEMS)[number]) => {
    if (item.key === 'cod' && codDisabled) return;
    const nextOpen = openSection === item.key ? null : item.key;
    setOpenSection(nextOpen);
    setSelectedKey(item.key);
    setPaymentMethod(item.method);
    setError('');
  };

  const handlePayNow = async () => {
    if (!selectedKey || placing) return;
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
        walletAmount: useWallet && walletAmount > 0 ? walletAmount : undefined,
      });

      if (paymentMethod !== 'cod' && paymentMethod !== 'wallet') {
        try {
          const initiated = await paymentsService.initiate(order.id, paymentMethod);
          await paymentsService.verify(
            order.id,
            initiated.payment.gatewayReference || `PAY-${Date.now()}`,
          );
        } catch {
          await paymentsService.verify(order.id).catch(() => undefined);
        }
      }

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

  const addressLabel = selectedAddress?.label
    ? selectedAddress.label.charAt(0).toUpperCase() + selectedAddress.label.slice(1)
    : 'Home';

  return (
    <div className="bk-co-page">
      <header className="bk-co-header">
        <div className="bk-co-header__logo">
          <BrandLogo />
        </div>
      </header>

      {!hydrated || bootLoading || cartLoading ? (
        <div className="bk-checkout__loading">
          <p>Loading checkout…</p>
        </div>
      ) : !user ? (
        <div className="bk-checkout__gate">
          <h2>Login to checkout</h2>
          <p>Sign in to place your Tapi Grocery order.</p>
          <button type="button" className="bk-checkout__gate-btn" onClick={() => setLoginOpen(true)}>
            Login
          </button>
        </div>
      ) : !items.length ? (
        <div className="bk-checkout__gate">
          <h2>Your cart is empty</h2>
          <p>Add items before checking out.</p>
          <Link href="/" className="bk-checkout__gate-btn" style={{ display: 'inline-block' }}>
            Browse products
          </Link>
        </div>
      ) : (
        <div className="bk-co-wrapper">
          <div className="bk-co-left">
            <h1 className="bk-co-heading">Select Payment Method</h1>

            <div className="bk-co-accordion-card">
              {!paymentReady ? (
                <div className="bk-co-pay-loader" aria-busy="true" aria-label="Loading payment methods">
                  <div className="bk-co-pay-spinner" />
                </div>
              ) : (
              ACCORDION_ITEMS.map((item) => {
                const isOpen = openSection === item.key;
                const isDisabled = item.key === 'cod' && codDisabled;
                return (
                  <div
                    key={item.key}
                    className={`bk-co-acc-item${item.mobileOnly ? ' bk-co-acc-item--mobile-only' : ''}`}
                  >
                    <button
                      type="button"
                      className={`bk-co-acc-btn${isDisabled ? ' bk-co-acc-btn--disabled' : ''}`}
                      aria-expanded={isOpen}
                      disabled={isDisabled}
                      onClick={() => handleToggleSection(item)}
                    >
                      <span className="bk-co-acc-label-col">
                        <span className={item.key === 'upi' ? 'bk-co-acc-label--upi' : undefined}>
                          {item.label}
                        </span>
                        {isDisabled ? (
                          <span className="bk-co-acc-sub">
                            Cash on delivery is not available for orders above ₹2,000.
                          </span>
                        ) : null}
                      </span>
                      <svg
                        className={`bk-co-acc-chev${isOpen ? ' is-open' : ''}`}
                        viewBox="0 0 20 20"
                        width={20}
                        height={20}
                        fill="#1C1C1C"
                        aria-hidden="true"
                      >
                        <path d="M4.48 7.38c0.28-0.28 0.76-0.28 1.060 0l4.46 4.48 4.48-4.48c0.28-0.28 0.76-0.28 1.060 0s0.28 0.78 0 1.060l-5 5c-0.3 0.3-0.78 0.3-1.060 0l-5-5c-0.3-0.28-0.3-0.76 0-1.060z" />
                      </svg>
                    </button>

                    {isOpen ? (
                      <div className="bk-co-acc-panel">
                        {item.key === 'wallets' ? (
                          <div className="bk-co-wallet-row">
                            <label className="bk-co-wallet-check">
                              <input
                                type="checkbox"
                                checked={useWallet}
                                disabled={walletBalance <= 0}
                                onChange={(e) => setUseWallet(e.target.checked)}
                              />
                              <span>Pay via Wallet (Balance: ₹{Math.round(walletBalance)})</span>
                            </label>
                          </div>
                        ) : null}

                        {item.key === 'card' ? (
                          <div className="bk-co-field-row">
                            <input
                              className="bk-co-input"
                              placeholder="Card number"
                              value={cardNumber}
                              onChange={(e) => setCardNumber(e.target.value)}
                            />
                            <div className="bk-co-field-grid">
                              <input className="bk-co-input" placeholder="MM / YY" />
                              <input className="bk-co-input" placeholder="CVV" />
                            </div>
                          </div>
                        ) : null}

                        {item.key === 'netbanking' ? (
                          <div className="bk-co-field-row">
                            <select
                              className="bk-co-input"
                              value={bankName}
                              onChange={(e) => setBankName(e.target.value)}
                            >
                              <option value="HDFC Bank">HDFC Bank</option>
                              <option value="ICICI Bank">ICICI Bank</option>
                              <option value="State Bank of India">State Bank of India</option>
                              <option value="Axis Bank">Axis Bank</option>
                            </select>
                          </div>
                        ) : null}

                        {item.key === 'upi' || item.key === 'upi_new' ? (
                          <div className="bk-co-field-row">
                            <input
                              className="bk-co-input"
                              placeholder="Enter UPI ID (e.g. name@upi)"
                              value={upiId}
                              onChange={(e) => setUpiId(e.target.value)}
                            />
                          </div>
                        ) : null}

                        {item.key === 'cod' ? (
                          <p className="bk-co-acc-note">
                            Please keep exact change handy to help us serve you better
                          </p>
                        ) : null}

                        {item.key === 'paylater' ? (
                          <p className="bk-co-acc-note">
                            Pay later using your eligible Simpl / Lazypay / Wallet balance.
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })
              )}
            </div>
          </div>

          <aside className="bk-co-right">
            <div className="bk-co-addr-card">
              <span className="bk-co-addr-title">Delivery Address</span>
              <p className="bk-co-addr-text">
                <strong>{addressLabel}: </strong>
                {selectedAddress?.fullAddress || 'No delivery address selected'}
              </p>
            </div>

            <div className="bk-co-cart-box">
              <div className="bk-co-cart-head">
                <span className="bk-co-cart-title">My Cart</span>
                <span className="bk-co-cart-count">
                  {itemCount} {itemCount === 1 ? 'item' : 'items'}
                </span>
              </div>

              {visibleItems.map((item) => {
                const linePrice = item.lineTotal || item.unitPrice * item.quantity;
                return (
                  <div key={item.id} className="bk-co-cart-item">
                    <div className="bk-co-cart-qty">{item.quantity}</div>
                    <div className="bk-co-cart-img-wrap">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        className="bk-co-cart-img"
                        src={item.product.imageUrl || ''}
                        alt={item.product.name}
                      />
                    </div>
                    <div className="bk-co-cart-info">
                      <p className="bk-co-cart-name">{item.product.name}</p>
                      <div className="bk-co-cart-unit">{item.variant.weightOrSize}</div>
                      <span className="bk-co-cart-price">₹{Math.round(linePrice)}</span>
                    </div>
                  </div>
                );
              })}

              {items.length > 4 ? (
                <button
                  type="button"
                  className="bk-co-show-more"
                  onClick={() => setShowAllItems((v) => !v)}
                >
                  {showAllItems ? 'Show less' : 'Show more'}
                </button>
              ) : null}
            </div>

            <div className="bk-co-pay-wrap">
              {error ? <p className="bk-co-error">{error}</p> : null}
              <button
                type="button"
                className={`bk-co-pay-btn${isPayReady ? ' is-ready' : ''}`}
                disabled={!isPayReady}
                onClick={() => void handlePayNow()}
              >
                {placing ? 'Placing order…' : 'Pay Now'}
              </button>
            </div>
          </aside>

          <div className="bk-co-mobile-pay">
            <button
              type="button"
              className={`bk-co-pay-btn${isPayReady ? ' is-ready' : ''}`}
              disabled={!isPayReady}
              onClick={() => void handlePayNow()}
            >
              {placing ? 'Placing order…' : 'Pay Now'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
