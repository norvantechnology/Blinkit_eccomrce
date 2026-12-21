'use client';

import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n/useI18n';
import { useCartStore } from '@/store/cartStore';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';

/** CartButton - Blinkit 112×52, radius 8; green when items present. Opens right drawer. */
export function CartButton({ className }: { className?: string }) {
  const { t } = useI18n();
  const cart = useCartStore((s) => s.cart);
  const user = useAuthStore((s) => s.user);
  const setLoginOpen = useUiStore((s) => s.setLoginOpen);
  const setCartDrawerOpen = useUiStore((s) => s.setCartDrawerOpen);
  const count = cart?.itemCount ?? 0;
  const total = cart?.bill?.grandTotal ?? 0;
  const enabled = count > 0;

  return (
    <div className={cn('bk-cart-wrap', className)}>
      <button
        type="button"
        className={cn('bk-cart', enabled && 'is-enabled')}
        aria-label={t('header.cart')}
        disabled={!enabled && !!user}
        onClick={() => {
          if (enabled) {
            setCartDrawerOpen(true);
            return;
          }
          if (!user) {
            setLoginOpen(true);
          }
        }}
      >
        {/* Blinkit CartButton__CartIcon (.iyUoPU): CustomFont glyph "r" */}
        <span className="bk-cart__icon" aria-hidden>
          r
        </span>
        <span className="bk-cart__text">
          {enabled ? (
            <>
              <span style={{ display: 'block', lineHeight: '16.1px' }}>
                {count} item{count === 1 ? '' : 's'}
              </span>
              <span className="bk-cart__price">₹{Math.round(total)}</span>
            </>
          ) : (
            t('header.cart')
          )}
        </span>
      </button>
    </div>
  );
}

/** MobileCartBar - Blinkit floating bottom green cart bar (<=1020px). */
export function MobileCartBar() {
  const { t } = useI18n();
  const pathname = usePathname();
  const cart = useCartStore((s) => s.cart);
  const cartDrawerOpen = useUiStore((s) => s.cartDrawerOpen);
  const setCartDrawerOpen = useUiStore((s) => s.setCartDrawerOpen);
  const count = cart?.itemCount ?? 0;
  const total = cart?.bill?.grandTotal ?? 0;
  const enabled = count > 0;
  const isPdp = pathname.startsWith('/pr/');
  const isAccountSubpage = pathname.startsWith('/account/');
  const hideOnRoute = pathname === '/checkout' || pathname === '/cart' || isAccountSubpage;
  const showMobileBar = enabled && !cartDrawerOpen && !hideOnRoute;

  if (hideOnRoute) return null;

  return (
    <button
      type="button"
      className={cn(
        'bk-mobile-cartbar',
        isPdp && 'bk-mobile-cartbar--above-pdp',
        !showMobileBar && 'bk-mobile-cartbar--hidden',
      )}
      aria-hidden={!showMobileBar}
      tabIndex={showMobileBar ? 0 : -1}
      onClick={() => {
        if (showMobileBar) setCartDrawerOpen(true);
      }}
      aria-label={
        enabled
          ? `View cart, ${count} items, ₹${Math.round(total)}`
          : 'View my cart'
      }
    >
      <span className="bk-mobile-cartbar__left">
        <span className="bk-mobile-cartbar__ico" aria-hidden>
          <svg
            className="bk-mobile-cartbar__ico-bg"
            viewBox="0 0 151.5 154.5"
            preserveAspectRatio="xMidYMid meet"
            style={{ maxWidth: '36px', height: '36px' }}
          >
            <g>
              <path
                fillOpacity={0.2}
                fill="#e1e1e1"
                d="M 35.5,-0.5 C 62.1667,-0.5 88.8333,-0.5 115.5,-0.5C 135.833,3.16667 147.833,15.1667 151.5,35.5C 151.5,63.1667 151.5,90.8333 151.5,118.5C 147.833,138.833 135.833,150.833 115.5,154.5C 88.8333,154.5 62.1667,154.5 35.5,154.5C 15.1667,150.833 3.16667,138.833 -0.5,118.5C -0.5,90.8333 -0.5,63.1667 -0.5,35.5C 3.16667,15.1667 15.1667,3.16667 35.5,-0.5 Z"
              />
            </g>
            <g>
              <path
                fillOpacity={0.93}
                fill="#fdfdfd"
                d="M 41.5,40.5 C 45.8333,40.5 50.1667,40.5 54.5,40.5C 57.0108,51.5431 59.6775,62.5431 62.5,73.5C 74.1667,73.5 85.8333,73.5 97.5,73.5C 99.4916,67.1906 101.492,60.8573 103.5,54.5C 91.8476,53.6675 80.1809,53.1675 68.5,53C 65.8333,51 65.8333,49 68.5,47C 82.1667,46.3333 95.8333,46.3333 109.5,47C 110.578,47.6739 111.245,48.6739 111.5,50C 108.806,60.4206 105.139,70.4206 100.5,80C 88.8381,80.4999 77.1714,80.6665 65.5,80.5C 65.2865,82.1439 65.6198,83.6439 66.5,85C 78.5,85.3333 90.5,85.6667 102.5,86C 111.682,90.8783 113.516,97.7117 108,106.5C 99.0696,112.956 92.0696,111.289 87,101.5C 86.2716,98.7695 86.4383,96.1029 87.5,93.5C 83.2047,92.3391 78.8713,92.1725 74.5,93C 77.4896,99.702 75.8229,105.035 69.5,109C 59.4558,111.977 53.4558,108.31 51.5,98C 51.8236,93.517 53.8236,90.017 57.5,87.5C 58.6309,85.9255 58.7975,84.2588 58,82.5C 55,71.1667 52,59.8333 49,48.5C 46.2037,47.7887 43.3704,47.122 40.5,46.5C 39.2291,44.1937 39.5624,42.1937 41.5,40.5 Z"
              />
            </g>
            <g>
              <path
                fillOpacity={0.2}
                fill="#e1e1e1"
                d="M 61.5,92.5 C 69.168,92.507 71.168,95.8403 67.5,102.5C 61.1974,104.363 58.3641,102.03 59,95.5C 60.045,94.6266 60.8783,93.6266 61.5,92.5 Z"
              />
            </g>
            <g>
              <path
                fillOpacity={0.202}
                fill="#e1e1e1"
                d="M 96.5,92.5 C 101.406,91.3057 104.406,93.139 105.5,98C 103.516,103.747 100.016,104.913 95,101.5C 93.0583,98.1406 93.5583,95.1406 96.5,92.5 Z"
              />
            </g>
          </svg>
        </span>
        <span className="bk-mobile-cartbar__meta">
          {enabled ? (
            <>
              <span className="bk-mobile-cartbar__count">
                {count === 1 ? t('cart.item', { n: count }) : t('cart.items', { n: count })}
              </span>
              <span className="bk-mobile-cartbar__total">
                <span className="bk-mobile-cartbar__rupee">₹</span>
                <span>{Math.round(total)}</span>
              </span>
            </>
          ) : (
            <span className="bk-mobile-cartbar__total">{t('header.cart')}</span>
          )}
        </span>
      </span>
      <span className="bk-mobile-cartbar__cta">
        {t('cart.viewCart')}
        <span className="bk-mobile-cartbar__arrow" aria-hidden />
      </span>
    </button>
  );
}
