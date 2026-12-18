'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import type { ProductCard as ProductCardType } from '@/services/products.service';
import { useCartStore } from '@/store/cartStore';
import { useLocationStore } from '@/store/locationStore';
import { blinkitTokens } from '@/lib/design-tokens';
import { getDeliveryTimerIcon } from '@/lib/eta';
import { useI18n } from '@/lib/i18n/useI18n';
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
export function ProductCard({ product, className, etaMinutes }: Props) {
  const { t } = useI18n();
  const storeEta = useLocationStore((s) => s.location?.etaMinutes ?? blinkitTokens.deliveryEtaMinutes);
  const displayEta = etaMinutes ?? storeEta;
  const cart = useCartStore((s) => s.cart);
  const addItem = useCartStore((s) => s.addItem);
  const updateItem = useCartStore((s) => s.updateItem);
  const removeItem = useCartStore((s) => s.removeItem);
  const mutating = useCartStore((s) => s.mutating);

  const variant = product.variant;
  const variantId = variant?.id;
  const stock = variant?.stock ?? 0;
  const outOfStock = !variantId || stock <= 0;
  const isWarmEta = displayEta >= 16;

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
    if (!variantId || outOfStock || mutating || !variant) return;
    await addItem(variantId, 1, {
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        imageUrl: product.imageUrl,
        brand: product.brand,
      },
      variant: {
        id: variant.id,
        sku: variant.sku,
        weightOrSize: variant.weightOrSize,
        mrp: variant.mrp,
        sellingPrice: variant.sellingPrice,
        discountPercent: variant.discountPercent,
        stock: variant.stock,
      },
    });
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
            <div className="bk-pcard__off" aria-label={`${discount}% OFF`}>
              <svg width="29" height="28" viewBox="0 0 29 28" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M28.9499 0C28.3999 0 27.9361 1.44696 27.9361 2.60412V27.9718L24.5708 25.9718L21.2055 27.9718L17.8402 25.9718L14.4749 27.9718L11.1096 25.9718L7.74436 27.9718L4.37907 25.9718L1.01378 27.9718V2.6037C1.01378 1.44655 0.549931 0 0 0H28.9499Z"
                  fill="#256FEF"
                />
              </svg>
              <span className="bk-pcard__off-text">
                {discount}%<br />{t('product.off')}
              </span>
            </div>
          ) : null}
        </div>

        <div className="bk-pcard__body">
          <span
            className={cn('bk-pcard__eta', isWarmEta && 'is-warm')}
            aria-label={`${displayEta} minutes`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="bk-pcard__eta-icon"
              src={getDeliveryTimerIcon(displayEta, 'chip')}
              alt=""
              width={10}
              height={10}
            />
            {t('product.mins', { n: displayEta })}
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
              <span className="bk-pcard__oos">{t('product.outOfStock')}</span>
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
                {t('product.add')}
              </button>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}
