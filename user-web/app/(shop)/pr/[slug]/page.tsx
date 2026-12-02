'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import {
  productsService,
  type ProductCard,
  type ProductDetail,
} from '@/services/products.service';
import { ProductShelf } from '@/components/product/ProductShelf';
import { useCartStore } from '@/store/cartStore';
import { wishlistService } from '@/services/cart.service';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import '@/styles/blinkit-catalog.css';

function formatInr(n: number | null | undefined) {
  if (n == null) return '';
  return `₹${Math.round(n)}`;
}

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || '';
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [related, setRelated] = useState<ProductCard[]>([]);
  const [fbt, setFbt] = useState<ProductCard[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [wishBusy, setWishBusy] = useState(false);
  const addItem = useCartStore((s) => s.addItem);
  const mutating = useCartStore((s) => s.mutating);
  const user = useAuthStore((s) => s.user);
  const setLoginOpen = useUiStore((s) => s.setLoginOpen);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const p = await productsService.get(slug);
        if (cancelled) return;
        setProduct(p);
        const [rel, bought] = await Promise.all([
          productsService.related(p.id, 'related').catch(() => []),
          productsService.related(p.id, 'frequently-bought-together').catch(() => []),
        ]);
        if (!cancelled) {
          setRelated(rel);
          setFbt(bought);
        }
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Not found');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (error) {
    return (
      <div className="bk-pdp">
        <p className="bk-plp__empty">{error}</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="bk-pdp">
        <p className="bk-plp__loading">Loading…</p>
      </div>
    );
  }

  const variant = product.variant || product.variants?.[0];
  const mrp = variant?.mrp;
  const price = variant?.sellingPrice ?? mrp ?? 0;
  const discount =
    variant?.discountPercent != null && variant.discountPercent > 0
      ? Math.round(variant.discountPercent)
      : mrp && price && mrp > price
        ? Math.round(((mrp - price) / mrp) * 100)
        : 0;

  const onAdd = async () => {
    if (!variant?.id) return;
    await addItem(variant.id, 1);
  };

  const onWish = async () => {
    if (!user) {
      setLoginOpen(true);
      return;
    }
    if (!variant?.id) return;
    setWishBusy(true);
    try {
      await wishlistService.add(variant.id);
    } catch {
      /* ignore duplicate */
    } finally {
      setWishBusy(false);
    }
  };

  return (
    <div>
      <div className="bk-pdp">
        <div className="bk-pdp__gallery">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.imageUrl || product.images?.[0]?.cdnUrl || ''}
            alt={product.name}
          />
        </div>
        <div>
          {product.brand?.name ? <p className="bk-pdp__brand">{product.brand.name}</p> : null}
          <h1 className="bk-pdp__name">{product.name}</h1>
          <p className="bk-pdp__size">{variant?.weightOrSize || '—'}</p>
          <div className="bk-pdp__price-row">
            <span className="bk-pdp__price">{formatInr(price)}</span>
            {mrp != null && mrp > price ? <span className="bk-pdp__mrp">{formatInr(mrp)}</span> : null}
            {discount > 0 ? <span className="bk-pdp__off">{discount}% OFF</span> : null}
          </div>
          <div className="bk-pdp__actions">
            <button
              type="button"
              className="bk-pdp__add"
              onClick={onAdd}
              disabled={!variant?.id || mutating || (variant?.stock ?? 0) <= 0}
            >
              {(variant?.stock ?? 0) <= 0 ? 'Out of stock' : 'ADD TO CART'}
            </button>
            <button type="button" className="bk-pdp__wish" onClick={onWish} disabled={wishBusy}>
              Wishlist
            </button>
          </div>

          {product.description ? (
            <div className="bk-pdp__section">
              <h2>Product details</h2>
              <p>{product.description}</p>
            </div>
          ) : null}
          {product.nutritionalInfo ? (
            <div className="bk-pdp__section">
              <h2>Nutritional info</h2>
              <p>{product.nutritionalInfo}</p>
            </div>
          ) : null}
          {product.ingredients ? (
            <div className="bk-pdp__section">
              <h2>Ingredients</h2>
              <p>{product.ingredients}</p>
            </div>
          ) : null}
          {product.storageInstructions ? (
            <div className="bk-pdp__section">
              <h2>Storage</h2>
              <p>{product.storageInstructions}</p>
            </div>
          ) : null}
        </div>
      </div>

      <div className="bk-page bk-page--home" style={{ paddingTop: 0 }}>
        <ProductShelf title="Frequently bought together" products={fbt} />
        <ProductShelf title="You might also like" products={related} />
      </div>
    </div>
  );
}
