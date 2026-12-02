'use client';

import Link from 'next/link';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n/useI18n';
import { useCartStore } from '@/store/cartStore';

/** CartButton - Blinkit 112×52, radius 8; green when items present. */
export function CartButton({ className }: { className?: string }) {
  const { t } = useI18n();
  const cart = useCartStore((s) => s.cart);
  const count = cart?.itemCount ?? 0;
  const total = cart?.bill?.grandTotal ?? 0;
  const enabled = count > 0;

  return (
    <div className={cn('bk-cart-wrap', className)}>
      <Link
        href="/cart"
        className={cn('bk-cart', enabled && 'is-enabled')}
        aria-label={t('header.cart')}
      >
        <span className="bk-cart__icon" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/blinkit-parity/icons/cart-white.svg"
            alt=""
            width={28}
            height={28}
          />
        </span>
        <span className="bk-cart__text">
          {enabled ? (
            <>
              {count} item{count === 1 ? '' : 's'}
              <br />
              <span style={{ fontSize: 12, fontWeight: 700 }}>₹{Math.round(total)}</span>
            </>
          ) : (
            t('header.cart')
          )}
        </span>
      </Link>
    </div>
  );
}
