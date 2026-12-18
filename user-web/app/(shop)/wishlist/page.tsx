'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { wishlistService } from '@/services/cart.service';
import type { ProductCard } from '@/services/products.service';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { useCartStore } from '@/store/cartStore';
import { useI18n } from '@/lib/i18n/useI18n';
import '@/styles/blinkit-catalog.css';

type WishRow = { id: string; product: ProductCard };

function formatInr(n: number | null | undefined) {
  if (n == null) return '';
  return `₹${Math.round(n)}`;
}

export default function WishlistPage() {
  const { t } = useI18n();
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const setLoginOpen = useUiStore((s) => s.setLoginOpen);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const [items, setItems] = useState<WishRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      const id = window.setTimeout(() => {
        setLoginOpen(true);
        setLoading(false);
      }, 0);
      return () => window.clearTimeout(id);
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await wishlistService.list();
        if (!cancelled) setItems(res.items || []);
      } catch {
        if (!cancelled) setItems([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, user, setLoginOpen]);

  const onRemove = async (id: string) => {
    setBusyId(id);
    try {
      await wishlistService.remove(id);
      setItems((prev) => prev.filter((row) => row.id !== id));
    } catch {
      /* ignore */
    } finally {
      setBusyId(null);
    }
  };

  const onMove = async (id: string) => {
    setBusyId(id);
    try {
      await wishlistService.moveToCart(id);
      setItems((prev) => prev.filter((row) => row.id !== id));
      await fetchCart();
    } catch {
      /* ignore */
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bk-wish">
      <h1 className="bk-wish__title">{t('wishlist.title')}</h1>
      {!user ? (
        <div className="bk-cart-empty">
          <h2>{t('account.login')}</h2>
          <button type="button" className="bk-pdp__add" onClick={() => setLoginOpen(true)}>
            {t('account.login')}
          </button>
        </div>
      ) : loading ? (
        <p className="bk-plp__loading">{t('plp.loading')}</p>
      ) : items.length === 0 ? (
        <div className="bk-cart-empty">
          <h2>{t('wishlist.empty')}</h2>
          <Link href="/">{t('cart.browse')}</Link>
        </div>
      ) : (
        <div className="bk-wish__list">
          {items.map((row) => {
            const v = row.product.variant;
            const price = v?.sellingPrice ?? v?.mrp ?? 0;
            const mrp = v?.mrp;
            return (
              <article key={row.id} className="bk-wish__row">
                <Link href={`/pr/${row.product.slug}`} className="bk-wish__media">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={row.product.imageUrl || ''} alt="" />
                </Link>
                <div className="bk-wish__body">
                  {row.product.brand?.name ? (
                    <p className="bk-wish__brand">{row.product.brand.name}</p>
                  ) : null}
                  <Link href={`/pr/${row.product.slug}`} className="bk-wish__name">
                    {row.product.name}
                  </Link>
                  <p className="bk-wish__meta">{v?.weightOrSize || '—'}</p>
                  <p className="bk-wish__price">
                    {formatInr(price)}
                    {mrp != null && mrp > price ? <span>{formatInr(mrp)}</span> : null}
                  </p>
                  <div className="bk-wish__actions">
                    <button
                      type="button"
                      className="bk-wish__btn is-primary"
                      disabled={busyId === row.id || (v?.stock ?? 0) <= 0}
                      onClick={() => void onMove(row.id)}
                    >
                      {(v?.stock ?? 0) <= 0 ? 'Out of stock' : 'Move to cart'}
                    </button>
                    <button
                      type="button"
                      className="bk-wish__btn"
                      disabled={busyId === row.id}
                      onClick={() => void onRemove(row.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
