'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { wishlistService } from '@/services/cart.service';
import type { ProductCard } from '@/services/products.service';
import { ProductCard as Card } from '@/components/product/ProductCard';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import '@/styles/blinkit-catalog.css';

export default function WishlistPage() {
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const setLoginOpen = useUiStore((s) => s.setLoginOpen);
  const [items, setItems] = useState<{ id: string; product: ProductCard }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      setLoginOpen(true);
      setLoading(false);
      return;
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

  return (
    <div className="bk-wish">
      <h1 className="bk-wish__title">Wishlist</h1>
      {!user ? (
        <div className="bk-cart-empty">
          <h2>Login to see wishlist</h2>
          <button type="button" className="bk-pdp__add" onClick={() => setLoginOpen(true)}>
            Login
          </button>
        </div>
      ) : loading ? (
        <p className="bk-plp__loading">Loading…</p>
      ) : items.length === 0 ? (
        <div className="bk-cart-empty">
          <h2>No saved items</h2>
          <p>Tap Wishlist on a product to save it here.</p>
          <Link href="/">Browse products</Link>
        </div>
      ) : (
        <div className="bk-plp__grid">
          {items.map((row) => (
            <Card key={row.id} product={row.product} />
          ))}
        </div>
      )}
    </div>
  );
}
