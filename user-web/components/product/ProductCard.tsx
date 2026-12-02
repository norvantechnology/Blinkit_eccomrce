'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import type { ProductCard as ProductCardType } from '@/services/products.service';
import { useCartStore } from '@/store/cartStore';
import { cn } from '@/lib/utils';

function formatInr(n: number | null | undefined) {
  if (n == null || Number.isNaN(n)) return '';
  return `₹${Math.round(n)}`;
}

type Props = {
  product: ProductCardType;
  className?: string;
  etaMinutes?: number;
};

/** Blinkit PLP / shelf product card - image, ETA chip, name, size, price, ADD stepper. */
export function ProductCard({ product, className, etaMinutes = 8 }: Props) {
  const cart = useCartStore((s) => s.cart);
  const addItem = useCartStore((s) => s.addItem);
  const updateItem = useCartStore((s) => s.updateItem);
  const removeItem = useCartStore((s) => s.removeItem);
  const mutating = useCartStore((s) => s.mutating);

  const variant = product.variant;
  const variantId = variant?.id;
  const stock = variant?.stock ?? 0;
  const outOfStock = !variantId || stock <= 0;

  const line = useMemo(() => {
    if (!variantId || !cart?.items?.length) return null;
    return cart.items.find((i) => i.variant.id === variantId) || null;
  }, [cart, variantId]);

  const qty = line?.quantity ?? 0;
  const mrp = variant?.mrp;
  const price = variant?.sellingPrice ?? mrp ?? 0;
  const discount =
    variant?.discountPercent != null && variant.discountPercent > 0
      ? Math.round(variant.discountPercent)
      : mrp && price && mrp > price
        ? Math.round(((mrp - price) / mrp) * 100)
        : 0;

  const onAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!variantId || outOfStock || mutating) return;
    await addItem(variantId, 1);
  };

  const onInc = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!line || mutating) return;
    if (qty >= stock) return;
    await updateItem(line.id, qty + 1);
  };

  const onDec = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!line || mutating) return;
    if (qty <= 1) {
      await removeItem(line.id);
      return;
    }
    await updateItem(line.id, qty - 1);
  };

  return (
    <article className={cn('bk-pcard', className)}>
      <Link href={`/pr/${product.slug}`} className="bk-pcard__link">
        <div className="bk-pcard__media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.imageUrl || '/blinkit-parity/icons/blinkit-app-logo.svg'}
            alt={product.name}
            className="bk-pcard__img"
            loading="lazy"
          />
          {discount > 0 ? (
            <span className="bk-pcard__off">{discount}% OFF</span>
          ) : null}
        </div>

        <div className="bk-pcard__body">
          <span className="bk-pcard__eta" aria-label={`${etaMinutes} minutes`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="bk-pcard__eta-icon"
              src="https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=90/assets/eta-icons/15-mins-filled.png"
              alt=""
              width={10}
              height={10}
            />
            {etaMinutes} MINS
          </span>
          <h3 className="bk-pcard__name">{product.name}</h3>
          <p className="bk-pcard__size">{variant?.weightOrSize || '—'}</p>
          <div className="bk-pcard__row">
            <div className="bk-pcard__prices">
              <span className="bk-pcard__price">{formatInr(price)}</span>
              {mrp != null && mrp > price ? (
                <span className="bk-pcard__mrp">{formatInr(mrp)}</span>
              ) : null}
            </div>

            {outOfStock ? (
              <span className="bk-pcard__oos">Out of stock</span>
            ) : qty > 0 ? (
              <div className="bk-pcard__stepper" role="group" aria-label="Quantity">
                <button type="button" className="bk-pcard__step" onClick={onDec} aria-label="Decrease">
                  −
                </button>
                <span className="bk-pcard__qty">{qty}</span>
                <button type="button" className="bk-pcard__step" onClick={onInc} aria-label="Increase">
                  +
                </button>
              </div>
            ) : (
              <button type="button" className="bk-pcard__add" onClick={onAdd} disabled={mutating}>
                ADD
              </button>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}
