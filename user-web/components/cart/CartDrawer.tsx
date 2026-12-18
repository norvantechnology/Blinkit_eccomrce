'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCartStore } from '@/store/cartStore';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { buildSelectedLocation, useLocationStore } from '@/store/locationStore';
import { blinkitTokens } from '@/lib/design-tokens';
import { EXTENDED_ETA_THRESHOLD_MINUTES } from '@/lib/eta';
import { addressesService, type Address } from '@/services/addresses.service';
import type { CartItem } from '@/services/cart.service';
import { productsService, type ProductCard } from '@/services/products.service';
import { AddressModal } from '@/components/account/AddressModal';
import { useI18n } from '@/lib/i18n/useI18n';
import '@/styles/blinkit-cart-drawer.css';

/* Blinkit official tip chip icons (downloaded from Blinkit CDN) */
type TipIconKind = '20' | '30' | '50' | 'custom';

const TIP_ICON_SRC: Record<TipIconKind, string> = {
  '20': 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/icons/tip-20.png',
  '30': 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/icons/tip-30.png',
  '50': 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/icons/tip-50.png',
  custom: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/icons/tip-custom.webp',
};

const TIP_PRESETS: ReadonlyArray<{ amount: number; icon: TipIconKind }> = [
  { amount: 20, icon: '20' },
  { amount: 30, icon: '30' },
  { amount: 50, icon: '50' },
];

function TipChipIcon({ kind }: { kind: TipIconKind }) {
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img className="bk-cdraw__tip-ico" src={TIP_ICON_SRC[kind]} alt="" width={20} height={20} />
  );
}

/** Blinkit shows struck delivery when waived — fallback if API fee is 0 */
const DEFAULT_DELIVERY_FEE = 35;
type BillInfoModalKind = 'delivery' | 'handling' | 'smallCart' | 'surge' | 'grandTotal';

const DEFAULT_FREE_DELIVERY_ABOVE = 149;
const DEFAULT_SMALL_CART_ABOVE = 99;
const DEFAULT_SURGE_ABOVE = 499;

function rupee(n: number) {
  return `₹${Math.round(n)}`;
}

function lineSavings(item: CartItem) {
  const mrp = item.variant.mrp ?? item.unitPrice;
  return Math.max(0, (mrp - item.unitPrice) * item.quantity);
}

function lineMrp(item: CartItem) {
  return (item.variant.mrp ?? item.unitPrice) * item.quantity;
}

function CartDrawerSkeleton() {
  return (
    <div className="bk-cdraw__skel" aria-busy="true" aria-label="Updating cart">
      <div className="bk-cdraw__skel-card">
        <div className="bk-cdraw__skel-row">
          <div className="bk-cdraw__skel-box" />
          <div className="bk-cdraw__skel-lines">
            <div className="bk-cdraw__skel-line" style={{ width: '58%' }} />
            <div className="bk-cdraw__skel-line" style={{ width: '38%' }} />
          </div>
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="bk-cdraw__skel-row">
            <div className="bk-cdraw__skel-box bk-cdraw__skel-thumb" />
            <div className="bk-cdraw__skel-lines">
              <div className="bk-cdraw__skel-line" style={{ width: '78%' }} />
              <div className="bk-cdraw__skel-line" style={{ width: '35%' }} />
              <div className="bk-cdraw__skel-line" style={{ width: '28%' }} />
            </div>
          </div>
        ))}
      </div>
      <div className="bk-cdraw__skel-card">
        <div className="bk-cdraw__skel-line" style={{ width: '42%' }} />
        <div className="bk-cdraw__skel-line" style={{ width: '88%' }} />
        <div className="bk-cdraw__skel-line" style={{ width: '70%' }} />
      </div>
    </div>
  );
}

function DrawerLine({ item }: { item: CartItem }) {
  const updateItem = useCartStore((s) => s.updateItem);
  const removeItem = useCartStore((s) => s.removeItem);
  const mrp = item.variant.mrp;
  const price = item.unitPrice;
  const linePrice = item.lineTotal || price * item.quantity;
  const showMrp = mrp != null && mrp > price;

  return (
    <div className="bk-cdraw__line">
      <div className="bk-cdraw__thumb-wrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="bk-cdraw__thumb" src={item.product.imageUrl || ''} alt="" />
      </div>
      <div className="bk-cdraw__line-body">
        <p className="bk-cdraw__name">{item.product.name}</p>
        <p className="bk-cdraw__meta">{item.variant.weightOrSize}</p>
        <div className="bk-cdraw__price-row">
          <span className="bk-cdraw__price">{rupee(linePrice)}</span>
          {showMrp ? <span className="bk-cdraw__mrp">{rupee(mrp * item.quantity)}</span> : null}
        </div>
      </div>
      <div className="bk-cdraw__stepper" role="group" aria-label="Quantity">
        <button
          type="button"
          aria-label="Decrease"
          onClick={() => {
            if (item.quantity <= 1) void removeItem(item.id);
            else void updateItem(item.id, item.quantity - 1);
          }}
        >
          <span className="bk-cdraw__stepper-ico" aria-hidden>
            U
          </span>
        </button>
        <span>{item.quantity}</span>
        <button
          type="button"
          aria-label="Increase"
          onClick={() => void updateItem(item.id, item.quantity + 1)}
        >
          <span className="bk-cdraw__stepper-ico" aria-hidden>
            5
          </span>
        </button>
      </div>
    </div>
  );
}

function SavingsBanner({
  amount,
  wavy,
  remainingForFreeDelivery = 0,
  deliveryChargeToSave = 0,
  surgeFreeAbove = 0,
}: {
  amount: number;
  wavy?: boolean;
  remainingForFreeDelivery?: number;
  deliveryChargeToSave?: number;
  surgeFreeAbove?: number;
}) {
  const showSurgeNudge = Boolean(wavy && surgeFreeAbove > 0);
  const showDeliveryNudge = Boolean(
    wavy && !showSurgeNudge && remainingForFreeDelivery > 0 && deliveryChargeToSave > 0,
  );
  if (amount <= 0 && !showSurgeNudge && !showDeliveryNudge) return null;
  /* Bill-details strip uses Blinkit zigzag.css (.cWYAbR) */
  if (wavy) {
    return (
      <div className="bk-cdraw__savings bk-cdraw__savings--bill">
        <div className="bk-cdraw__savings-zig" aria-hidden />
        <div className="bk-cdraw__savings-body">
          {amount > 0 ? (
            <div className="bk-cdraw__savings-row">
              <span>Your total savings</span>
              <strong>{rupee(amount)}</strong>
            </div>
          ) : null}
          {showSurgeNudge ? (
            <p className="bk-cdraw__savings-nudge">
              No surge charge for orders above <strong>{rupee(surgeFreeAbove)}</strong>
            </p>
          ) : showDeliveryNudge ? (
            <p className="bk-cdraw__savings-nudge">
              Shop for {rupee(remainingForFreeDelivery)} more to{' '}
              <strong>save {rupee(deliveryChargeToSave)}</strong> on delivery charge
            </p>
          ) : null}
        </div>
      </div>
    );
  }
  return (
    <div className="bk-cdraw__savings">
      <span>Your total savings</span>
      <strong>{rupee(amount)}</strong>
    </div>
  );
}

const CHECKOUT_ADDRESS_KEY = 'bk_checkout_address';

const DUMMY_DRAWER_ADDRESSES: Address[] = [
  {
    id: 'dummy-addr-1',
    userId: 'dummy',
    label: 'home',
    fullAddress: 'B-402, Goyal Intercity, Drive In Rd, Thaltej, Ahmedabad, Gujarat 380054',
    landmark: 'Near Drive In Cinema',
    isDefault: false,
    lat: 23.0487,
    lng: 72.5293,
  },
  {
    id: 'dummy-addr-2',
    userId: 'dummy',
    label: 'work',
    fullAddress: '503, Westgate Business Bay, SG Highway, Makarba, Ahmedabad, Gujarat 380051',
    landmark: 'Opposite YMCA Club',
    isDefault: false,
    lat: 23.0056,
    lng: 72.5015,
  },
  {
    id: 'dummy-addr-3',
    userId: 'dummy',
    label: 'home',
    fullAddress: '12, Sunrise Park Society, Bodakdev, Ahmedabad, Gujarat 380054',
    landmark: 'Near Judges Bungalow',
    isDefault: false,
    lat: 23.0385,
    lng: 72.5172,
  },
  {
    id: 'dummy-addr-4',
    userId: 'dummy',
    label: 'other',
    fullAddress: 'A-704, Safal Profitaire, Corporate Rd, Prahlad Nagar, Ahmedabad, Gujarat 380015',
    landmark: 'Near AUDA Garden',
    isDefault: false,
    lat: 23.0124,
    lng: 72.5078,
  },
  {
    id: 'dummy-addr-5',
    userId: 'dummy',
    label: 'home',
    fullAddress: '302, Ratnakar Nine Square, Keshavbaug, Vastrapur, Ahmedabad, Gujarat 380015',
    landmark: 'Near Vastrapur Lake',
    isDefault: false,
    lat: 23.0342,
    lng: 72.5289,
  },
  {
    id: 'dummy-addr-6',
    userId: 'dummy',
    label: 'work',
    fullAddress: '801, Titanium City Centre, 100 Feet Anand Nagar Rd, Satellite, Ahmedabad, Gujarat 380015',
    landmark: 'Near Sachin Tower',
    isDefault: false,
    lat: 23.0156,
    lng: 72.5234,
  },
  {
    id: 'dummy-addr-7',
    userId: 'dummy',
    label: 'home',
    fullAddress: 'C-105, Shivalik Avenue, Bodakdev, Ahmedabad, Gujarat 380054',
    landmark: 'Near Pakwan Cross Rd',
    isDefault: false,
    lat: 23.0398,
    lng: 72.5098,
  },
  {
    id: 'dummy-addr-8',
    userId: 'dummy',
    label: 'other',
    fullAddress: '45, Gulmohar Greens, Science City Rd, Sola, Ahmedabad, Gujarat 380060',
    landmark: 'Near CIMS Hospital',
    isDefault: false,
    lat: 23.0762,
    lng: 72.5112,
  },
  {
    id: 'dummy-addr-9',
    userId: 'dummy',
    label: 'home',
    fullAddress: '902, Sun Embark, Navrangpura, Ahmedabad, Gujarat 380009',
    landmark: 'Near Commerce Six Rd',
    isDefault: false,
    lat: 23.0378,
    lng: 72.5562,
  },
  {
    id: 'dummy-addr-10',
    userId: 'dummy',
    label: 'work',
    fullAddress: '1104, Pinnacle Business Park, Prahlad Nagar, Ahmedabad, Gujarat 380015',
    landmark: 'Near Corporate Rd',
    isDefault: false,
    lat: 23.0119,
    lng: 72.5091,
  },
];

function padDummyAddresses(list: Address[]): Address[] {
  if (list.length >= 10) return list;
  const needed = 10 - list.length;
  return [...list, ...DUMMY_DRAWER_ADDRESSES.slice(0, needed)];
}

export function CartDrawer() {
  const { t } = useI18n();
  const router = useRouter();
  const open = useUiStore((s) => s.cartDrawerOpen);
  const setOpen = useUiStore((s) => s.setCartDrawerOpen);
  const setLoginOpen = useUiStore((s) => s.setLoginOpen);
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const cart = useCartStore((s) => s.cart);
  const loading = useCartStore((s) => s.loading);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const addItem = useCartStore((s) => s.addItem);
  const removeItem = useCartStore((s) => s.removeItem);
  const setLocation = useLocationStore((s) => s.setLocation);
  const etaMinutes = useLocationStore((s) => s.location?.etaMinutes ?? blinkitTokens.deliveryEtaMinutes);
  const isExtendedEta = etaMinutes >= EXTENDED_ETA_THRESHOLD_MINUTES;
  const timerIconSrc =
    'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=180/assets/eta-icons/15-mins-filled.png';

  const tip = useCartStore((s) => s.tip);
  const setTip = useCartStore((s) => s.setTip);
  const donate = useCartStore((s) => s.donate);
  const setDonate = useCartStore((s) => s.setDonate);
  const [customOpen, setCustomOpen] = useState(false);
  const [customTip, setCustomTip] = useState('');
  const [subTotalOpen, setSubTotalOpen] = useState(false);
  const [feedingModalOpen, setFeedingModalOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<BillInfoModalKind | null>(null);
  const [addons, setAddons] = useState<ProductCard[]>([]);
  const [view, setView] = useState<'cart' | 'address' | 'oos'>('cart');
  const [cartBusy, setCartBusy] = useState(false);
  const busyTimerRef = useRef<number | null>(null);
  const [removingOos, setRemovingOos] = useState(false);
  const [addresses, setAddresses] = useState<Address[]>(() => padDummyAddresses([]));
  const [addressesLoading] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(CHECKOUT_ADDRESS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Address;
      return parsed && parsed.id && parsed.fullAddress ? parsed : null;
    } catch {
      return null;
    }
  });
  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [editingAddr, setEditingAddr] = useState<Address | null>(null);

  useEffect(() => {
    if (!open || !user) return;
    let active = true;
    addressesService
      .list()
      .then((list) => {
        if (active) setAddresses(padDummyAddresses(list));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, user]);

  useEffect(() => {
    if (!open || addons.length > 0) return;
    let active = true;
    productsService
      .list({ limit: 8 })
      .then((res) => {
        if (active) setAddons(res.products || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, addons.length]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !hydrated) return;
    void fetchCart();
  }, [open, hydrated, fetchCart]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (infoModal) setInfoModal(null);
      else if (feedingModalOpen) setFeedingModalOpen(false);
      else setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, infoModal, feedingModalOpen, setOpen]);

  const items = useMemo(() => cart?.items ?? [], [cart?.items]);
  const oosItems = useMemo(() => items.filter((i) => (i.variant?.stock ?? 1) <= 0), [items]);
  const availableItems = useMemo(() => items.filter((i) => (i.variant?.stock ?? 1) > 0), [items]);
  const availableCount = availableItems.reduce((n, i) => n + i.quantity, 0);
  const bill = cart?.bill;
  const itemCount = oosItems.length > 0 ? availableCount : (cart?.itemCount || items.reduce((n, i) => n + i.quantity, 0));

  const itemsMrpTotal = useMemo(
    () => items.reduce((sum, item) => sum + lineMrp(item), 0),
    [items],
  );

  const visibleAddons = useMemo(() => {
    const inCart = new Set(items.map((i) => i.product.id));
    return addons.filter((p) => p.variant?.id && p.variant.sellingPrice != null && !inCart.has(p.id)).slice(0, 6);
  }, [addons, items]);

  const deliveryIsFree = !bill?.deliveryFee;
  const deliveryListed = bill?.deliveryFee || bill?.deliveryFeeBase || DEFAULT_DELIVERY_FEE;
  const handling = bill?.handlingFee ?? 0;
  const smallCart = bill?.smallOrderFee ?? 0;
  const smallCartAbove = bill?.smallCartAbove ?? DEFAULT_SMALL_CART_ABOVE;
  const surgeCharge = bill?.surgeCharge ?? 0;
  const surgeFreeAbove = bill?.surgeFreeAbove ?? DEFAULT_SURGE_ABOVE;
  const freeDeliveryAbove = bill?.freeDeliveryAbove ?? DEFAULT_FREE_DELIVERY_ABOVE;
  const remainingForFreeDelivery =
    !deliveryIsFree && freeDeliveryAbove > (bill?.itemTotal || 0)
      ? Math.max(0, Math.round(freeDeliveryAbove - (bill?.itemTotal || 0)))
      : 0;

  const itemSavings = useMemo(() => {
    const itemSave = items.reduce((sum, item) => sum + lineSavings(item), 0);
    const mrpGap = Math.max(0, itemsMrpTotal - (bill?.itemTotal || 0));
    return Math.max(itemSave, mrpGap);
  }, [items, itemsMrpTotal, bill?.itemTotal]);

  /* Blinkit "Your total savings" = item MRP cuts + coupon + waived delivery */
  const savings = useMemo(() => {
    const deliverySave = deliveryIsFree ? deliveryListed : 0;
    return itemSavings + (bill?.discount || 0) + deliverySave;
  }, [itemSavings, bill?.discount, deliveryIsFree, deliveryListed]);

  const donationAmount = donate ? 1 : 0;
  const displaySubTotal = (bill?.itemTotal || 0) + donationAmount;
  const displayMrpSubTotal = itemsMrpTotal + donationAmount;
  /* Blinkit cart bill has no platform fee row — drop it from payable display */
  const payable =
    (bill?.grandTotal || 0) - (bill?.platformFee || 0) + tip + donationAmount;

  useEffect(() => {
    return () => {
      if (busyTimerRef.current) window.clearTimeout(busyTimerRef.current);
    };
  }, []);

  const close = () => {
    if (busyTimerRef.current) {
      window.clearTimeout(busyTimerRef.current);
      busyTimerRef.current = null;
    }
    setCartBusy(false);
    setInfoModal(null);
    setFeedingModalOpen(false);
    setView('cart');
    setOpen(false);
  };

  const handleSelectAddress = (addr: Address) => {
    setSelectedAddress(addr);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(CHECKOUT_ADDRESS_KEY, JSON.stringify(addr));
      } catch {
        /* ignore */
      }
    }
    setLocation(
      buildSelectedLocation({
        label: addr.label || 'Home',
        fullAddress: addr.fullAddress,
        lat: addr.lat ?? 23.0225,
        lng: addr.lng ?? 72.5714,
      }),
    );
    setView('cart');
    setCartBusy(true);
    if (busyTimerRef.current) window.clearTimeout(busyTimerRef.current);
    busyTimerRef.current = window.setTimeout(() => {
      setCartBusy(false);
      busyTimerRef.current = null;
    }, 550);
  };

  const hasAddressBar = Boolean(user && selectedAddress);

  const applyCustomTip = () => {
    const n = Math.round(Number(customTip));
    if (!Number.isFinite(n) || n <= 0) return;
    setTip(n);
    setCustomOpen(false);
  };

  if (!open) return null;

  return (
    <div className="bk-cdraw" role="dialog" aria-modal="true" aria-label="My Cart">
      <button type="button" className="bk-cdraw__backdrop" aria-label="Close cart" onClick={close} />
      <aside className="bk-cdraw__panel">
        {view === 'oos' ? (
          <div className="bk-cdraw__oos-view">
            <div className="bk-cdraw__oos-nav">
              <button
                type="button"
                className="bk-cdraw__oos-back"
                aria-label="Back to My Cart"
                onClick={() => setView('cart')}
              >
                {'\u0153'}
              </button>
              <div className="bk-cdraw__oos-nav-title">
                {oosItems.length} {oosItems.length === 1 ? 'Product' : 'Products'} unavailable
              </div>
            </div>
            <div className="bk-cdraw__oos-info">
              <p>remove the unavailable item to procced to checkout</p>
            </div>
            <div className="bk-cdraw__oos-list">
              {oosItems.map((item) => {
                const linePrice = item.lineTotal || item.unitPrice * item.quantity;
                return (
                  <div key={item.id} className="bk-cdraw__oos-row">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className="bk-cdraw__oos-img"
                      src={item.product.imageUrl || ''}
                      alt={item.product.name}
                    />
                    <div className="bk-cdraw__oos-details">
                      <div className="bk-cdraw__oos-name">{item.product.name}</div>
                      <div className="bk-cdraw__oos-price">{rupee(linePrice)}</div>
                      <div className="bk-cdraw__oos-meta">
                        <span className="bk-cdraw__oos-unit">{item.variant.weightOrSize}</span>
                        <span className="bk-cdraw__oos-status">
                          {item.quantity} {item.quantity === 1 ? 'item' : 'items'} unavailable
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              className="bk-cdraw__oos-btn"
              disabled={removingOos}
              onClick={async () => {
                if (removingOos) return;
                setRemovingOos(true);
                try {
                  await Promise.all(oosItems.map((i) => removeItem(i.id)));
                  setView('cart');
                } finally {
                  setRemovingOos(false);
                }
              }}
            >
              {removingOos
                ? 'Removing…'
                : `Remove ${oosItems.length} ${oosItems.length === 1 ? 'Product' : 'Products'} and Proceed`}
            </button>
          </div>
        ) : (
          <>
            <header className="bk-cdraw__head">
              <button type="button" className="bk-cdraw__back" onClick={close} aria-label="Close">
                <span className="bk-cdraw__back-ico" aria-hidden>
                  {'\u0153'}
                </span>
                <span className="bk-cdraw__title">{t('header.cart')}</span>
              </button>
              <button
                type="button"
                className="bk-cdraw__share"
                onClick={() => {
                  const text = `Check out my cart (${itemCount} items)`;
                  if (navigator.share) void navigator.share({ title: 'My Cart', text, url: window.location.origin });
                  else void navigator.clipboard?.writeText(`${text} — ${window.location.origin}`);
                }}
              >
                {/* Blinkit carticon CustomFont "r" before Share */}
                <span className="bk-cdraw__share-ico" aria-hidden>
                  r
                </span>
                Share
              </button>
            </header>

            <div className={`bk-cdraw__scroll${hasAddressBar ? ' has-address-bar' : ''}`}>
          {cartBusy ? (
            <CartDrawerSkeleton />
          ) : !hydrated || loading ? (
            <p className="bk-cdraw__loading">Loading cart…</p>
          ) : !items.length ? (
            <div className="bk-cdraw__empty">
              {/* Blinkit carticon CustomFont "r" */}
              <span className="bk-cdraw__empty-ico" aria-hidden>
                r
              </span>
              <h2>Your cart is empty</h2>
              <p>You can go to home page to see more products</p>
              <button type="button" className="bk-cdraw__browse" onClick={close}>
                Browse products
              </button>
            </div>
          ) : (
            <>
              {oosItems.length > 0 ? (
                <div className="bk-cdraw__oos-banner-wrap">
                  <div className="bk-cdraw__oos-banner">
                    <div className="bk-cdraw__oos-banner-copy">
                      <div className="bk-cdraw__oos-banner-title">
                        {oosItems.length} out of stock {oosItems.length === 1 ? 'item' : 'items'} removed
                      </div>
                      <div className="bk-cdraw__oos-banner-sub">you can continue to checkout</div>
                    </div>
                    <button
                      type="button"
                      className="bk-cdraw__oos-review-btn"
                      onClick={() => setView('oos')}
                    >
                      Review
                    </button>
                  </div>
                </div>
              ) : null}

              <SavingsBanner amount={savings} />

              <section className="bk-cdraw__shipment">
                <div className={`bk-cdraw__ship-head${isExtendedEta ? ' is-extended' : ''}`}>
                  <span className={`bk-cdraw__timer${isExtendedEta ? ' is-extended' : ''}`} aria-hidden>
                    {/* Blinkit eta-icons timer (.cIvmvB from timer.css) */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="bk-cdraw__timer-img" src={timerIconSrc} alt="" />
                  </span>
                  <div>
                    <p className="bk-cdraw__ship-title">Delivery in {etaMinutes} minutes</p>
                    <p className="bk-cdraw__ship-eta">
                      Shipment of {itemCount} item{itemCount === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
                <div className="bk-cdraw__lines">
                  {availableItems.map((item) => (
                    <DrawerLine key={item.id} item={item} />
                  ))}
                </div>
              </section>

              {visibleAddons.length ? (
                <section className="bk-cdraw__addons" aria-label="Before you checkout">
                  <h2>Before you checkout</h2>
                  <div className="bk-cdraw__addons-rail no-scrollbar">
                    {visibleAddons.map((p) => {
                      const v = p.variant;
                      if (!v || v.sellingPrice == null) return null;
                      return (
                        <div key={p.id} className="bk-cdraw__addon">
                          <Link href={`/pr/${p.slug}`} className="bk-cdraw__addon-img" onClick={close}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.imageUrl || ''} alt={p.name} loading="lazy" />
                          </Link>
                          <div className="bk-cdraw__addon-name">{p.name}</div>
                          <div className="bk-cdraw__addon-size">{v.weightOrSize}</div>
                          <div className="bk-cdraw__addon-foot">
                            <span className="bk-cdraw__addon-price">{rupee(v.sellingPrice)}</span>
                            <button
                              type="button"
                              className="bk-cdraw__addon-add"
                              onClick={() =>
                                void addItem(v.id, 1, {
                                  product: {
                                    id: p.id,
                                    name: p.name,
                                    slug: p.slug,
                                    imageUrl: p.imageUrl,
                                    brand: p.brand,
                                  },
                                  variant: v,
                                })
                              }
                            >
                              ADD
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ) : null}

              {bill ? (
                <section className="bk-cdraw__bill">
                  <h2>{t('cart.billDetails')}</h2>

                  <div className="bk-cdraw__bill-row">
                    <span className="bk-cdraw__bill-label">
                      <span className="bk-cdraw__bill-ico icon-food-menu-fill" aria-hidden />
                      {donate ? 'Sub total' : 'Items total'}
                      {donate ? (
                        <button
                          type="button"
                          className={`bk-cdraw__sub-toggle${subTotalOpen ? ' is-open' : ''}`}
                          aria-expanded={subTotalOpen}
                          aria-label={subTotalOpen ? 'Collapse sub total details' : 'Expand sub total details'}
                          onClick={() => setSubTotalOpen((v) => !v)}
                        >
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden>
                            <path
                              d="M6 9l6 6 6-6"
                              stroke="currentColor"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      ) : null}
                      {savings > 0 ? (
                        <span className="bk-cdraw__saved-pill">Saved {rupee(savings)}</span>
                      ) : null}
                    </span>
                    <span className="bk-cdraw__bill-vals">
                      {displayMrpSubTotal > displaySubTotal ? (
                        <s className="bk-cdraw__strike">{rupee(displayMrpSubTotal)}</s>
                      ) : null}
                      <span>{rupee(displaySubTotal)}</span>
                    </span>
                  </div>

                  {donate && subTotalOpen ? (
                    <div className="bk-cdraw__bill-sub">
                      <div className="bk-cdraw__bill-sub-row">
                        <span>MRP</span>
                        <span>{rupee(itemsMrpTotal)}</span>
                      </div>
                      <div className="bk-cdraw__bill-sub-row">
                        <span>Feeding India donation</span>
                        <span>{rupee(donationAmount)}</span>
                      </div>
                      {itemSavings > 0 ? (
                        <div className="bk-cdraw__bill-sub-row">
                          <span>Product Discount</span>
                          <span className="bk-cdraw__val-blue">-{rupee(itemSavings)}</span>
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  {bill.discount > 0 ? (
                    <div className="bk-cdraw__bill-row">
                      <span className="bk-cdraw__bill-label">
                        Coupon discount{cart?.couponCode ? ` (${cart.couponCode})` : ''}
                      </span>
                      <span className="bk-cdraw__val-green">−{rupee(bill.discount)}</span>
                    </div>
                  ) : null}

                  <div className="bk-cdraw__bill-row">
                    <span className="bk-cdraw__bill-label">
                      <span className="bk-cdraw__bill-ico icon-delivery" aria-hidden />
                      Delivery charge
                      <button
                        type="button"
                        className="bk-cdraw__info icon-info-line"
                        onClick={() => setInfoModal('delivery')}
                        aria-label="About delivery charge"
                      />
                    </span>
                    <span className="bk-cdraw__bill-vals">
                      {deliveryIsFree ? (
                        <>
                          <s className="bk-cdraw__strike">{rupee(deliveryListed)}</s>
                          <span className="bk-cdraw__val-blue">FREE</span>
                        </>
                      ) : (
                        <span>{rupee(bill.deliveryFee)}</span>
                      )}
                    </span>
                  </div>

                  <div className="bk-cdraw__bill-row">
                    <span className="bk-cdraw__bill-label">
                      <span className="bk-cdraw__bill-ico icon-order-bag-fill" aria-hidden />
                      Handling charge
                      <button
                        type="button"
                        className="bk-cdraw__info icon-info-line"
                        onClick={() => setInfoModal('handling')}
                        aria-label="About handling charge"
                      />
                    </span>
                    <span>{rupee(handling)}</span>
                  </div>

                  {smallCart > 0 ? (
                    <div className="bk-cdraw__bill-row">
                      <span className="bk-cdraw__bill-label">
                        <span className="bk-cdraw__bill-ico icon-grocery-cart-fill" aria-hidden />
                        Small cart charge
                        <button
                          type="button"
                          className="bk-cdraw__info icon-info-line"
                          onClick={() => setInfoModal('smallCart')}
                          aria-label="About small cart charge"
                        />
                      </span>
                      <span>{rupee(smallCart)}</span>
                    </div>
                  ) : null}

                  {surgeCharge > 0 ? (
                    <div className="bk-cdraw__bill-row">
                      <span className="bk-cdraw__bill-label">
                        <span className="bk-cdraw__bill-ico" aria-hidden>
                          <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                            <circle cx="8" cy="8" r="7.2" fill="#363636" />
                            <path
                              d="M4.2 10.4l2.5-2.6 1.8 1.5 3.1-3.4M9.6 5.9h2v2"
                              stroke="#ffffff"
                              strokeWidth="1.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </span>
                        High demand surge charge
                        <button
                          type="button"
                          className="bk-cdraw__info icon-info-line"
                          onClick={() => setInfoModal('surge')}
                          aria-label="About high demand surge charge"
                        />
                      </span>
                      <span>{rupee(surgeCharge)}</span>
                    </div>
                  ) : null}

                  {tip > 0 ? (
                    <div className="bk-cdraw__bill-row">
                      <span className="bk-cdraw__bill-label">
                        <span className="bk-cdraw__bill-ico icon-user-fill" aria-hidden />
                        Tip for your delivery partner
                      </span>
                      <span>{rupee(tip)}</span>
                    </div>
                  ) : null}

                  <div className="bk-cdraw__bill-row is-total">
                    <span className="bk-cdraw__bill-label">
                      Grand total
                      <button
                        type="button"
                        className="bk-cdraw__info icon-info-line"
                        onClick={() => setInfoModal('grandTotal')}
                        aria-label="About grand total"
                      />
                    </span>
                    <span>{rupee(payable)}</span>
                  </div>

                  <SavingsBanner
                    amount={savings}
                    wavy
                    remainingForFreeDelivery={remainingForFreeDelivery}
                    deliveryChargeToSave={bill.deliveryFee}
                    surgeFreeAbove={surgeCharge > 0 ? surgeFreeAbove : 0}
                  />
                </section>
              ) : null}

              <section className="bk-cdraw__donate">
                <div className="bk-cdraw__donate-ico" aria-hidden>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/icons/feeding_india_icon_v6.png"
                    alt=""
                    width={40}
                    height={40}
                  />
                </div>
                <div className="bk-cdraw__donate-copy">
                  <strong>Feeding India donation</strong>
                  <div className="bk-cdraw__donate-sub">
                    <span>
                      Working towards a malnutrition free India. Feeding India...
                      <button
                        type="button"
                        className="bk-cdraw__donate-more"
                        onClick={() => setFeedingModalOpen(true)}
                      >
                        read more
                      </button>
                    </span>
                  </div>
                </div>
                <label className="bk-cdraw__donate-check">
                  <span>₹1</span>
                  <input
                    type="checkbox"
                    checked={donate}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setDonate(next);
                      setSubTotalOpen(next);
                    }}
                    aria-label="Add Feeding India donation of ₹1"
                  />
                </label>
              </section>

              <section className="bk-cdraw__tip">
                <div className="bk-cdraw__tip-head">
                  <div className="bk-cdraw__tip-copy">
                    <h2>Tip your delivery partner</h2>
                    <p className="bk-cdraw__tip-sub">
                      Your kindness means a lot! 100% of your tip will go directly to your delivery partner.
                    </p>
                  </div>
                  {tip > 0 ? (
                    <div className="bk-cdraw__tip-selected">
                      <span className="bk-cdraw__tip-amt">₹ {Math.round(tip)}</span>
                      <button
                        type="button"
                        className="bk-cdraw__tip-clear"
                        onClick={() => {
                          setTip(0);
                          setCustomOpen(false);
                          setCustomTip('');
                        }}
                      >
                        Clear
                      </button>
                    </div>
                  ) : null}
                </div>
                <div className="bk-cdraw__tip-row">
                  {TIP_PRESETS.map((row) => {
                    const isSelected = tip === row.amount && !customOpen;
                    return (
                      <button
                        key={row.amount}
                        type="button"
                        aria-pressed={isSelected}
                        className={`bk-cdraw__tip-chip${isSelected ? ' is-active' : ''}`}
                        onClick={() => {
                          setTip(isSelected ? 0 : row.amount);
                          setCustomOpen(false);
                          setCustomTip('');
                        }}
                      >
                        <TipChipIcon kind={row.icon} />
                        <span>{rupee(row.amount)}</span>
                      </button>
                    );
                  })}
                  {(() => {
                    const isCustomActive =
                      customOpen || (tip > 0 && !TIP_PRESETS.some((t) => t.amount === tip));
                    return (
                      <button
                        type="button"
                        aria-pressed={isCustomActive}
                        className={`bk-cdraw__tip-chip${isCustomActive ? ' is-active' : ''}`}
                        onClick={() => {
                          if (customOpen) {
                            setCustomOpen(false);
                          } else if (isCustomActive) {
                            setTip(0);
                            setCustomTip('');
                          } else {
                            setCustomOpen(true);
                            setTip(0);
                          }
                        }}
                      >
                        <TipChipIcon kind="custom" />
                        <span>{isCustomActive && tip > 0 && !customOpen ? rupee(tip) : 'Custom'}</span>
                      </button>
                    );
                  })()}
                </div>
                {customOpen ? (
                  <div className="bk-cdraw__tip-custom-row">
                    <input
                      inputMode="numeric"
                      placeholder="Enter tip amount"
                      value={customTip}
                      autoFocus
                      onChange={(e) => setCustomTip(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') applyCustomTip();
                      }}
                    />
                    <button type="button" onClick={applyCustomTip}>
                      Add tip
                    </button>
                  </div>
                ) : null}
              </section>

              <section className="bk-cdraw__policy" aria-label="Cancellation Policy">
                <h2>Cancellation Policy</h2>
                <p>
                  Orders cannot be cancelled once packed for delivery. In case of unexpected delays, a refund
                  will be provided, if applicable.
                </p>
              </section>
            </>
          )}
        </div>

        {items.length && !cartBusy ? (
          <footer className={`bk-cdraw__foot${hasAddressBar ? ' has-address-bar' : ''}`}>
            {hasAddressBar && selectedAddress ? (
              <div className="bk-cdraw__addr-bar">
                <div className="bk-cdraw__addr-ico-wrap" aria-hidden>
                  <span className="bk-cdraw__addr-ico">E</span>
                </div>
                <div className="bk-cdraw__addr-copy">
                  <div className="bk-cdraw__addr-title">
                    Delivering to{' '}
                    {selectedAddress.label
                      ? selectedAddress.label.charAt(0).toUpperCase() + selectedAddress.label.slice(1)
                      : 'Home'}
                  </div>
                  <div className="bk-cdraw__addr-sub">{selectedAddress.fullAddress}</div>
                </div>
                <button
                  type="button"
                  className="bk-cdraw__addr-change"
                  onClick={() => setView('address')}
                >
                  Change
                </button>
              </div>
            ) : null}
            <div className={hasAddressBar ? 'bk-cdraw__foot-cta' : undefined}>
              <button
                type="button"
                className="bk-cdraw__proceed"
                style={{ border: 0, cursor: 'pointer' }}
                onClick={() => {
                  if (!user) {
                    close();
                    setLoginOpen(true);
                    return;
                  }
                  if (!selectedAddress) {
                    setView('address');
                    return;
                  }
                  setCartBusy(true);
                  if (busyTimerRef.current) window.clearTimeout(busyTimerRef.current);
                  busyTimerRef.current = window.setTimeout(() => {
                    close();
                    router.push('/checkout');
                  }, 450);
                }}
              >
                <span className="bk-cdraw__proceed-total">
                  {rupee(payable)}
                  <small>TOTAL</small>
                </span>
                <span className="bk-cdraw__proceed-cta">
                  {t('cart.proceedToPay')}
                  <span className="bk-cdraw__proceed-ico" aria-hidden>
                    f
                  </span>
                </span>
              </button>
            </div>
          </footer>
        ) : null}
          </>
        )}

        {view === 'address' ? (
          <div
            className="bk-cdraw__addr-overlay"
            onClick={(e) => {
              if (e.target === e.currentTarget) setView('cart');
            }}
          >
            <button
              type="button"
              className="bk-cdraw__addr-close"
              aria-label="Close address selector"
              onClick={() => setView('cart')}
            >
              ×
            </button>
            <div className="bk-cdraw__addr-view">
              <div className="bk-cdraw__addr-nav">
                <button
                  type="button"
                  className="bk-cdraw__addr-back"
                  aria-label="Back to My Cart"
                  onClick={() => setView('cart')}
                />
                <div className="bk-cdraw__addr-nav-title">Select delivery address</div>
              </div>
              <div className="bk-cdraw__addr-body">
                <button
                  type="button"
                  className="bk-cdraw__addr-add"
                  onClick={() => {
                    setEditingAddr(null);
                    setAddrModalOpen(true);
                  }}
                >
                  <span className="bk-cdraw__addr-add-ico" aria-hidden />
                  Add a new address
                </button>
                <div className="bk-cdraw__addr-heading">Your saved address</div>
                {addressesLoading ? (
                  <p className="bk-cdraw__loading">Loading addresses…</p>
                ) : (
                  <div className="bk-cdraw__addr-list">
                    {addresses.map((addr) => {
                      const labelText = addr.label ? addr.label.charAt(0).toUpperCase() + addr.label.slice(1) : 'Home';
                      return (
                        <div
                          key={addr.id}
                          role="button"
                          tabIndex={0}
                          className="bk-cdraw__addr-item"
                          onClick={() => handleSelectAddress(addr)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleSelectAddress(addr);
                            }
                          }}
                        >
                          <div className="bk-cdraw__addr-item-ico">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/icons/account/address-home-v5.png" alt={labelText} />
                          </div>
                          <div className="bk-cdraw__addr-item-details">
                            <div className="bk-cdraw__addr-item-label">{labelText}</div>
                            <div className="bk-cdraw__addr-item-text">{addr.fullAddress}</div>
                            <button
                              type="button"
                              className="bk-cdraw__addr-edit"
                              aria-label={`Edit ${labelText} address`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingAddr(addr);
                                setAddrModalOpen(true);
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </aside>

      <AddressModal
        open={addrModalOpen}
        onClose={() => {
          setAddrModalOpen(false);
          setEditingAddr(null);
        }}
        editing={editingAddr}
        onSaved={(saved) => {
          setAddrModalOpen(false);
          setEditingAddr(null);
          setAddresses((prev) => {
            const idx = prev.findIndex((a) => a.id === saved.id);
            if (idx >= 0) {
              const next = [...prev];
              next[idx] = saved;
              return next;
            }
            return [saved, ...prev];
          });
          handleSelectAddress(saved);
        }}
      />

      {infoModal ? (
        <div
          className="bk-cdraw__fmodal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bk-bill-info-title"
        >
          <button
            type="button"
            className="bk-cdraw__fmodal-backdrop"
            aria-label="Close fee details dialog"
            onClick={() => setInfoModal(null)}
          />
          <div className="bk-cdraw__fmodal-wrap bk-cdraw__fmodal-wrap--compact">
            <button
              type="button"
              className="bk-cdraw__fmodal-close"
              aria-label="Close"
              onClick={() => setInfoModal(null)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M18 6L6 18M6 6l12 12"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <div className="bk-cdraw__fmodal-card bk-cdraw__fmodal-card--left">
              <div className="bk-cdraw__fmodal-body bk-cdraw__fmodal-body--compact">
                <h3 id="bk-bill-info-title">
                  {infoModal === 'delivery'
                    ? 'Delivery charge'
                    : infoModal === 'handling'
                      ? 'Handling charge'
                      : infoModal === 'smallCart'
                        ? 'Small cart charge'
                        : infoModal === 'surge'
                          ? 'High demand surge charge'
                          : 'Grand total'}
                </h3>
                {infoModal === 'delivery' ? (
                  <div className="bk-cdraw__fmodal-tiers">
                    <p className={!deliveryIsFree ? 'is-current' : 'is-muted'}>
                      {rupee(deliveryListed)} for orders below {rupee(freeDeliveryAbove)}
                    </p>
                    <p className={deliveryIsFree ? 'is-current' : 'is-muted'}>
                      ₹0 for orders above {rupee(freeDeliveryAbove)}
                    </p>
                  </div>
                ) : (
                  <p>
                    {infoModal === 'handling'
                      ? 'For proper handling and ensuring high quality quick deliveries'
                      : infoModal === 'smallCart'
                        ? `No small cart charge for orders above ${rupee(smallCartAbove)}`
                        : infoModal === 'surge'
                          ? `No surge charge for orders above ${rupee(surgeFreeAbove)}`
                          : 'Amount is inclusive of GST. For detailed breakup, please refer your tax invoice.'}
                  </p>
                )}
              </div>
              <button
                type="button"
                className="bk-cdraw__fmodal-ok"
                onClick={() => setInfoModal(null)}
              >
                Sounds good
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {feedingModalOpen ? (
        <div
          className="bk-cdraw__fmodal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bk-feeding-modal-title"
        >
          <button
            type="button"
            className="bk-cdraw__fmodal-backdrop"
            aria-label="Close Daily Feeding Program dialog"
            onClick={() => setFeedingModalOpen(false)}
          />
          <div className="bk-cdraw__fmodal-wrap">
            <button
              type="button"
              className="bk-cdraw__fmodal-close"
              aria-label="Close"
              onClick={() => setFeedingModalOpen(false)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M18 6L6 18M6 6l12 12"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <div className="bk-cdraw__fmodal-card">
              <div className="bk-cdraw__fmodal-body">
                <h3 id="bk-feeding-modal-title">Daily Feeding Program</h3>
                <p>
                  Working towards a malnutrition free India. Feeding India is a not-for-profit
                  organisation, working to solve hunger, malnutrition and food wastage in India. Your
                  contribution will help us serve regular meals to marginalised communities across
                  India. All donations made by Indian taxpayers are eligible for tax deduction under
                  Section 80G of the Income Tax Act, 1961.Please refer the link{' '}
                  <a
                    href="https://www.feedingindia.org/terms/donor"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    https://www.feedingindia.org/terms/donor
                  </a>{' '}
                  for detailed terms &amp; conditions
                </p>
              </div>
              <button
                type="button"
                className="bk-cdraw__fmodal-ok"
                onClick={() => setFeedingModalOpen(false)}
              >
                Sounds good
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
