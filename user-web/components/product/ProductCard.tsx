'use client';

import Link from 'next/link';
import { createPortal } from 'react-dom';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ProductCard as ProductCardType, ProductVariant } from '@/services/products.service';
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

const REVIEW_COUNT_SAMPLES = [
  '37,688',
  '91,308',
  '9,317',
  '5,411',
  '1.2 lac',
  '5.2 lac',
  '14,290',
  '28,410',
  '4,862',
  '62,140',
];

function getProductRatingMeta(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return {
    isHalfLast: hash % 3 !== 0,
    countLabel: REVIEW_COUNT_SAMPLES[hash % REVIEW_COUNT_SAMPLES.length],
  };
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
  const [imgLoaded, setImgLoaded] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [product.imageUrl]);

  const variantsList = useMemo<ProductVariant[]>(() => {
    if (product.variants && product.variants.length > 0) return product.variants;
    return product.variant ? [product.variant] : [];
  }, [product.variants, product.variant]);

  const hasOptions = variantsList.length >= 2;
  const variant = product.variant ?? variantsList[0] ?? null;
  const variantId = variant?.id;
  const stock = variant?.stock ?? 0;
  const outOfStock = !variantId || (variantsList.every((v) => (v.stock ?? 0) <= 0));
  const isWarmEta = displayEta >= 16;

  const cartLinesByVariant = useMemo(() => {
    const map = new Map<string, NonNullable<typeof cart>['items'][number]>();
    if (!cart?.items?.length) return map;
    for (const item of cart.items) {
      map.set(item.variant.id, item);
    }
    return map;
  }, [cart]);

  const line = variantId ? cartLinesByVariant.get(variantId) ?? null : null;
  const activeLines = useMemo(
    () => variantsList.map((v) => cartLinesByVariant.get(v.id)).filter(Boolean) as NonNullable<typeof cart>['items'],
    [variantsList, cartLinesByVariant],
  );
  const totalQty = useMemo(
    () => activeLines.reduce((sum, item) => sum + item.quantity, 0),
    [activeLines],
  );

  const qty = hasOptions ? totalQty : (line?.quantity ?? 0);
  const ratingMeta = useMemo(
    () => getProductRatingMeta(product.id || product.slug || product.name),
    [product.id, product.slug, product.name],
  );
  const mrp = variant?.mrp;
  const price = variant?.sellingPrice ?? mrp ?? 0;
  const discount =
    variant?.discountPercent != null && variant.discountPercent > 0
      ? Math.round(variant.discountPercent)
      : mrp && price && mrp > price
        ? Math.round(((mrp - price) / mrp) * 100)
        : 0;

  const addSpecificVariant = async (target: ProductVariant) => {
    if (mutating || (target.stock ?? 0) <= 0) return;
    await addItem(target.id, 1, {
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        imageUrl: product.imageUrl,
        brand: product.brand,
      },
      variant: {
        id: target.id,
        sku: target.sku,
        weightOrSize: target.weightOrSize,
        mrp: target.mrp,
        sellingPrice: target.sellingPrice,
        discountPercent: target.discountPercent,
        stock: target.stock,
      },
    });
  };

  const onAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock || mutating) return;
    if (hasOptions) {
      setSheetOpen(true);
      return;
    }
    if (!variant) return;
    await addSpecificVariant(variant);
  };

  const onInc = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (mutating) return;
    if (hasOptions && activeLines.length !== 1) {
      setSheetOpen(true);
      return;
    }
    const targetLine = hasOptions ? activeLines[0] : line;
    if (!targetLine) return;
    const maxStock = targetLine.variant.stock ?? stock;
    if (targetLine.quantity >= maxStock) return;
    await updateItem(targetLine.id, targetLine.quantity + 1);
  };

  const onDec = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (mutating) return;
    if (hasOptions && activeLines.length !== 1) {
      setSheetOpen(true);
      return;
    }
    const targetLine = hasOptions ? activeLines[0] : line;
    if (!targetLine) return;
    if (targetLine.quantity <= 1) {
      await removeItem(targetLine.id);
      return;
    }
    await updateItem(targetLine.id, targetLine.quantity - 1);
  };

  const renderCta = (isFloat = false) => {
    if (outOfStock) {
      return isFloat ? null : <span className="bk-pcard__oos">{t('product.outOfStock')}</span>;
    }
    if (qty > 0) {
      return (
        <div className="bk-pcard__stepper" role="group" aria-label="Quantity">
          <button type="button" className="bk-pcard__step" onClick={onDec} aria-label="Decrease">
            −
          </button>
          <span className="bk-pcard__qty">{qty}</span>
          <button type="button" className="bk-pcard__step" onClick={onInc} aria-label="Increase">
            +
          </button>
        </div>
      );
    }
    return (
      <button
        type="button"
        className={cn('bk-pcard__add', hasOptions && 'has-options')}
        onClick={onAdd}
        disabled={mutating}
      >
        <span className="bk-pcard__add-label">{t('product.add')}</span>
        {hasOptions ? (
          <span className="bk-pcard__add-opts">{variantsList.length} options</span>
        ) : null}
      </button>
    );
  };

  return (
    <article className={cn('bk-pcard', className)}>
      <Link href={`/pr/${product.slug}`} className="bk-pcard__link">
        <div className="bk-pcard__media-wrap">
          <div className="bk-pcard__media">
            {!imgLoaded ? <span className="bk-pcard__skel" aria-hidden="true" /> : null}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={product.imageUrl || '/blinkit-parity/icons/blinkit-app-logo.svg'}
              alt={product.name}
              className={cn('bk-pcard__img', !imgLoaded && 'is-loading')}
              loading="lazy"
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgLoaded(true)}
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
          <div className="bk-pcard__float-cta">{renderCta(true)}</div>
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
          <div className="bk-pcard__rating" aria-hidden="true">
            <span className="bk-pcard__stars">
              <span className="bk-pcard__star">{'\uE905'}</span>
              <span className="bk-pcard__star">{'\uE905'}</span>
              <span className="bk-pcard__star">{'\uE905'}</span>
              <span className="bk-pcard__star">{'\uE905'}</span>
              <span className="bk-pcard__star">{ratingMeta.isHalfLast ? '\uE950' : '\uE905'}</span>
            </span>
            <span className="bk-pcard__rating-count">{ratingMeta.countLabel}</span>
          </div>
          <p className="bk-pcard__size">{variant?.weightOrSize || '—'}</p>
          <div className="bk-pcard__row">
            <div className="bk-pcard__prices">
              <span className="bk-pcard__price">{formatInr(price)}</span>
              {mrp != null && mrp > price ? (
                <span className="bk-pcard__mrp">{formatInr(mrp)}</span>
              ) : null}
            </div>
            {renderCta(false)}
          </div>
        </div>
      </Link>

      {sheetOpen && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="bk-vsheet-backdrop"
              role="presentation"
              onClick={() => setSheetOpen(false)}
            >
              <div
                className="bk-vsheet"
                role="dialog"
                aria-modal="true"
                aria-label={product.name}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  className="bk-vsheet__close"
                  onClick={() => setSheetOpen(false)}
                  aria-label="Close"
                >
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M18 6L6 18M6 6L18 18"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <div className="bk-vsheet__head">
                  <div className="bk-vsheet__title-wrap">
                    <h4 className="bk-vsheet__title">{product.name}</h4>
                  </div>
                </div>
                <div className="bk-vsheet__body">
                  {variantsList.map((v) => {
                    const vLine = cartLinesByVariant.get(v.id);
                    const vQty = vLine?.quantity ?? 0;
                    const vStock = v.stock ?? 0;
                    const vMrp = v.mrp;
                    const vPrice = v.sellingPrice ?? vMrp ?? 0;
                    const vDisc =
                      v.discountPercent != null && v.discountPercent > 0
                        ? Math.round(v.discountPercent)
                        : vMrp && vPrice && vMrp > vPrice
                          ? Math.round(((vMrp - vPrice) / vMrp) * 100)
                          : 0;
                    return (
                      <div key={v.id} className="bk-vsheet__card">
                        <div className="bk-vsheet__thumb-wrap">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={product.imageUrl || '/blinkit-parity/icons/blinkit-app-logo.svg'}
                            alt={v.weightOrSize}
                            className="bk-vsheet__thumb"
                          />
                        </div>
                        <div className="bk-vsheet__info">
                          <span className="bk-vsheet__unit">{v.weightOrSize}</span>
                          <div className="bk-vsheet__price-row">
                            <span className="bk-vsheet__price">{formatInr(vPrice)}</span>
                            {vMrp != null && vMrp > vPrice ? (
                              <span className="bk-vsheet__mrp">{formatInr(vMrp)}</span>
                            ) : null}
                            {vDisc > 0 ? (
                              <span className="bk-vsheet__disc">{vDisc}% OFF</span>
                            ) : null}
                          </div>
                        </div>
                        <div className="bk-vsheet__cta">
                          {vStock <= 0 ? (
                            <span className="bk-pcard__oos">{t('product.outOfStock')}</span>
                          ) : vQty > 0 && vLine ? (
                            <div className="bk-pcard__stepper" role="group" aria-label="Quantity">
                              <button
                                type="button"
                                className="bk-pcard__step"
                                onClick={() =>
                                  vQty <= 1 ? removeItem(vLine.id) : updateItem(vLine.id, vQty - 1)
                                }
                                aria-label="Decrease"
                              >
                                −
                              </button>
                              <span className="bk-pcard__qty">{vQty}</span>
                              <button
                                type="button"
                                className="bk-pcard__step"
                                onClick={() => {
                                  if (vQty < vStock) updateItem(vLine.id, vQty + 1);
                                }}
                                aria-label="Increase"
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="bk-pcard__add"
                              onClick={() => addSpecificVariant(v)}
                              disabled={mutating}
                            >
                              {t('product.add')}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </article>
  );
}
