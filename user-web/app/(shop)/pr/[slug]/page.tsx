'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import {
  productsService,
  type ProductCard,
  type ProductDetail,
  type ProductVariant,
} from '@/services/products.service';
import { ProductShelf } from '@/components/product/ProductShelf';
import { ProductSeoSection } from '@/components/product/ProductSeoSection';
import { useCartStore } from '@/store/cartStore';
import { useLocationStore } from '@/store/locationStore';
import { blinkitTokens } from '@/lib/design-tokens';
import { useI18n } from '@/lib/i18n/useI18n';
import '@/styles/blinkit-catalog.css';

function formatInr(n: number | null | undefined) {
  if (n == null) return '';
  return `₹${Math.round(n)}`;
}

const STAGE_SIZE = 480;
const LENS_SIZE = 288; // Blinkit react-image-magnify: 480 / 2.5 * 1.5
const LARGE_SIZE = 1200; // 2.5x of 480
const ZOOM_RATIO = LARGE_SIZE / STAGE_SIZE;

const PROMISES = [
  {
    icon: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/icons/pdp/10_minute_delivery.png',
    title: 'Round The Clock Delivery',
    description:
      'Get items delivered to your doorstep from dark stores near you, whenever you need them.',
  },
  {
    icon: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/icons/pdp/Best_Prices_Offers.png',
    title: 'Best Prices & Offers',
    description: 'Best price destination with offers directly from the manufacturers.',
  },
  {
    icon: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/icons/pdp/Wide_Assortment.png',
    title: 'Wide Assortment',
    description:
      'Choose from 30,000+ products across food, personal care, household & other categories.',
  },
];

function DietaryBadge({ dietType, name }: { dietType?: string | null; name: string }) {
  const resolved =
    dietType ||
    (/\b(chicken|mutton|meat|fish|jerky|prawn|seafood|bacon|ham|pepperoni)\b/i.test(name)
      ? 'non_veg'
      : 'veg');

  if (resolved === 'non_veg') {
    return (
      <span className="bk-pdp__diet bk-pdp__diet--nonveg" title="Non Veg" aria-label="Non Veg" role="img">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <rect x="1.25" y="1.25" width="17.5" height="17.5" rx="3" stroke="#BF2938" strokeWidth="1.5" />
          <path d="M10 5L14.8 14H5.2L10 5Z" fill="#BF2938" />
        </svg>
      </span>
    );
  }

  return (
    <span
      className="bk-pdp__diet bk-pdp__diet--veg icon-food-icon"
      title="Vegetarian"
      aria-label="Vegetarian"
      role="img"
    />
  );
}

export default function ProductDetailPage() {
  const { t } = useI18n();
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || '';
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [related, setRelated] = useState<ProductCard[]>([]);
  const [fbt, setFbt] = useState<ProductCard[]>([]);
  const [substitutes, setSubstitutes] = useState<ProductCard[]>([]);
  const [activeImage, setActiveImage] = useState<string>('');
  const [variantId, setVariantId] = useState<string>('');
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [kfOpen, setKfOpen] = useState(false);
  const etaMinutes = useLocationStore((s) => s.location?.etaMinutes ?? blinkitTokens.deliveryEtaMinutes);
  const [error, setError] = useState<string | null>(null);

  const thumbsRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [thumbCanPrev, setThumbCanPrev] = useState(false);
  const [thumbCanNext, setThumbCanNext] = useState(false);
  const [zoomActive, setZoomActive] = useState(false);
  const [lensPos, setLensPos] = useState({ left: 96, top: 96 });

  const updateLensFromPointer = useCallback((clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const relX = ((clientX - rect.left) / rect.width) * STAGE_SIZE;
    const relY = ((clientY - rect.top) / rect.height) * STAGE_SIZE;
    const left = Math.max(0, Math.min(STAGE_SIZE - LENS_SIZE, relX - LENS_SIZE / 2));
    const top = Math.max(0, Math.min(STAGE_SIZE - LENS_SIZE, relY - LENS_SIZE / 2));
    setLensPos({ left, top });
  }, []);

  const syncThumbNav = useCallback(() => {
    const el = thumbsRef.current;
    if (!el) return;
    setThumbCanPrev(el.scrollLeft > 4);
    setThumbCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  const cart = useCartStore((s) => s.cart);
  const addItem = useCartStore((s) => s.addItem);
  const updateItem = useCartStore((s) => s.updateItem);
  const removeItem = useCartStore((s) => s.removeItem);
  const mutating = useCartStore((s) => s.mutating);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const p = await productsService.get(slug);
        if (cancelled) return;
        setProduct(p);
        const firstVariant = p.variant || p.variants?.[0];
        setVariantId(firstVariant?.id || '');
        setActiveImage(p.imageUrl || p.images?.[0]?.cdnUrl || '');
        const [rel, bought, subs] = await Promise.all([
          productsService.related(p.id, 'related').catch(() => []),
          productsService.related(p.id, 'frequently-bought-together').catch(() => []),
          productsService.related(p.id, 'substitutes').catch(() => []),
        ]);
        if (!cancelled) {
          setRelated(rel);
          setFbt(bought);
          setSubstitutes(subs);
        }
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Not found');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const variant: ProductVariant | null = useMemo(() => {
    if (!product) return null;
    if (variantId && product.variants?.length) {
      return product.variants.find((v) => v.id === variantId) || product.variant || null;
    }
    return product.variant || product.variants?.[0] || null;
  }, [product, variantId]);

  const gallery = useMemo(() => {
    if (!product) return [];
    const urls = [
      ...(product.images || []).map((i) => i.cdnUrl),
      product.imageUrl,
    ].filter(Boolean) as string[];
    return Array.from(new Set(urls));
  }, [product]);

  useEffect(() => {
    syncThumbNav();
    const raf = window.requestAnimationFrame(syncThumbNav);
    window.addEventListener('resize', syncThumbNav);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', syncThumbNav);
    };
  }, [gallery, syncThumbNav]);

  const activeIndex = useMemo(() => {
    if (!gallery.length) return 0;
    const idx = gallery.indexOf(activeImage);
    return idx >= 0 ? idx : 0;
  }, [gallery, activeImage]);

  const stepGallery = (dir: -1 | 1) => {
    if (!gallery.length) return;
    const nextIdx = Math.max(0, Math.min(gallery.length - 1, activeIndex + dir));
    setActiveImage(gallery[nextIdx]);
    const el = thumbsRef.current;
    if (el) {
      el.scrollBy({ left: dir * 156, behavior: 'smooth' });
    }
  };

  const detailFields = useMemo(() => {
    if (!product) return [];
    if (Array.isArray(product.attributes) && product.attributes.length > 0) {
      return product.attributes.map((a, idx) => ({
        label: a.label,
        value: a.value,
        primary: a.collapsed ?? idx === 0,
      }));
    }
    const fields: Array<{ label: string; value: string; primary?: boolean }> = [];
    if (variant?.weightOrSize) {
      fields.push({ label: 'Unit', value: variant.weightOrSize, primary: true });
    }
    if (product.shelfLife) {
      fields.push({ label: 'Shelf Life', value: product.shelfLife, primary: true });
    }
    if (product.description) {
      fields.push({ label: 'Description', value: product.description, primary: true });
    }
    if (product.nutritionalInfo) {
      fields.push({ label: 'Nutritional Info', value: product.nutritionalInfo, primary: true });
    }
    if (product.ingredients) {
      fields.push({ label: 'Ingredients', value: product.ingredients });
    }
    if (product.storageInstructions) {
      fields.push({ label: 'Storage Tips', value: product.storageInstructions });
    }
    if (product.manufacturerDetails) {
      fields.push({
        label: "Manufacturer's Name and Address",
        value: product.manufacturerDetails,
      });
    }
    const attrObj =
      product.attributes && !Array.isArray(product.attributes) && typeof product.attributes === 'object'
        ? (product.attributes as Record<string, string>)
        : null;
    fields.push({
      label: 'Country of Origin',
      value: attrObj?.countryOfOrigin || 'India',
    });
    fields.push({
      label: 'Return Policy',
      value:
        attrObj?.returnPolicy ||
        'Only replacement or refund is permitted within 72 hours if the item is found damaged, expired, or incorrect.',
    });
    fields.push({
      label: 'Disclaimer',
      value:
        attrObj?.disclaimer ||
        'Every effort is made to maintain accuracy of all information. Actual product packaging and materials may contain additional details.',
    });
    return fields;
  }, [product, variant]);

  if (error) {
    return (
      <div className="bk-pdp-page">
        <div className="bk-pdp">
          <p className="bk-plp__empty">{error}</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="bk-pdp-page">
        <div className="bk-pdp">
          <p className="bk-plp__loading">Loading…</p>
        </div>
      </div>
    );
  }

  const mrp = variant?.mrp;
  const price = variant?.sellingPrice ?? mrp ?? 0;
  const discount =
    variant?.discountPercent != null && variant.discountPercent > 0
      ? Math.floor(variant.discountPercent)
      : mrp && price && mrp > price
        ? Math.floor(((mrp - price) / mrp) * 100)
        : 0;
  const stock = variant?.stock ?? 0;
  const outOfStock = stock <= 0;
  const line = cart?.items?.find((i) => i.variant.id === variant?.id) || null;
  const qty = line?.quantity ?? 0;

  const primaryDetails = detailFields.filter((f) => f.primary);
  const extraDetails = detailFields.filter((f) => !f.primary);
  const visibleDetails =
    showMoreDetails || primaryDetails.length === 0
      ? detailFields
      : primaryDetails;

  const onAdd = async () => {
    if (!variant?.id || outOfStock || mutating) return;
    await addItem(variant.id, 1, {
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        imageUrl: product.imageUrl || gallery[0] || null,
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

  const displayedImage = activeImage || gallery[0] || '';

  return (
    <div className="bk-pdp-page">
      <div className="bk-pdp">
        <div className="bk-pdp__left">
          <div className="bk-pdp__gallery">
            <div className="bk-pdp__stage">
              <div
                ref={stageRef}
                className="bk-pdp__zoom-stage"
                onMouseEnter={(e) => {
                  updateLensFromPointer(e.clientX, e.clientY);
                  setZoomActive(true);
                }}
                onMouseMove={(e) => {
                  updateLensFromPointer(e.clientX, e.clientY);
                  if (!zoomActive) setZoomActive(true);
                }}
                onMouseLeave={() => setZoomActive(false)}
                onClick={(e) => {
                  updateLensFromPointer(e.clientX, e.clientY);
                  setZoomActive(true);
                }}
                onTouchStart={(e) => {
                  const x = e.touches[0]?.clientX;
                  if (x !== undefined) {
                    (e.currentTarget as HTMLDivElement).dataset.touchX = String(x);
                  }
                }}
                onTouchEnd={(e) => {
                  const startX = Number((e.currentTarget as HTMLDivElement).dataset.touchX || '0');
                  const endX = e.changedTouches[0]?.clientX;
                  if (!startX || endX === undefined || gallery.length <= 1) return;
                  const diff = startX - endX;
                  if (Math.abs(diff) > 36) stepGallery(diff > 0 ? 1 : -1);
                }}
              >
                <div
                  className="bk-pdp__track"
                  style={{ transform: `translateX(-${Math.max(0, activeIndex) * 100}%)` }}
                >
                  {(gallery.length > 0 ? gallery : [displayedImage]).map((url, idx) => (
                    <div key={`${url}-${idx}`} className="bk-pdp__slide">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt={product.name} className="bk-pdp__stage-img" />
                    </div>
                  ))}
                </div>
                <div className="bk-pdp__zoom-masks" aria-hidden="true">
                  <div
                    className="bk-pdp__zoom-shade"
                    style={{
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: lensPos.top,
                      opacity: zoomActive ? 1 : 0,
                    }}
                  />
                  <div
                    className="bk-pdp__zoom-shade"
                    style={{
                      top: lensPos.top,
                      left: 0,
                      width: lensPos.left,
                      height: LENS_SIZE,
                      opacity: zoomActive ? 1 : 0,
                    }}
                  />
                  <div
                    className="bk-pdp__zoom-shade"
                    style={{
                      top: lensPos.top,
                      right: 0,
                      width: Math.max(0, STAGE_SIZE - lensPos.left - LENS_SIZE),
                      height: LENS_SIZE,
                      opacity: zoomActive ? 1 : 0,
                    }}
                  />
                  <div
                    className="bk-pdp__zoom-shade"
                    style={{
                      top: lensPos.top + LENS_SIZE,
                      left: 0,
                      width: '100%',
                      height: Math.max(0, STAGE_SIZE - lensPos.top - LENS_SIZE),
                      opacity: zoomActive ? 1 : 0,
                    }}
                  />
                </div>
              </div>
              {gallery.length > 0 ? (
                <ul className="bk-pdp__dots" aria-label="Product images">
                  {gallery.map((url, idx) => (
                    <li key={url}>
                      <button
                        type="button"
                        className={`bk-pdp__dot${activeIndex === idx ? ' is-active' : ''}`}
                        aria-label={`View image ${idx + 1}`}
                        onClick={() => setActiveImage(url)}
                      />
                    </li>
                  ))}
                </ul>
              ) : null}

              {(() => {
                const kfList: Array<{ label: string; value: string }> = [];
                if (product.attributes && typeof product.attributes === 'object' && !Array.isArray(product.attributes)) {
                  for (const [k, v] of Object.entries(product.attributes)) {
                    if (v != null && String(v).trim()) {
                      kfList.push({
                        label: k.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()).trim(),
                        value: String(v).trim(),
                      });
                    }
                  }
                }
                if (product.shelfLife) {
                  kfList.push({ label: 'Shelf Life', value: product.shelfLife });
                }
                const activeVar = product.variants?.find((v) => v.id === variantId) || product.variants?.[0];
                if (activeVar?.weightOrSize) {
                  kfList.push({ label: 'Unit', value: activeVar.weightOrSize });
                }
                if (product.brand?.name) {
                  kfList.push({ label: 'Brand', value: product.brand.name });
                }
                const visibleKf = kfList.slice(0, 4);
                if (visibleKf.length === 0) return null;

                return (
                  <div className="bk-pdp__kf-wrap">
                    <button
                      type="button"
                      className={`bk-pdp__kf-open${kfOpen ? ' is-hidden' : ''}`}
                      aria-label="Open key features"
                      aria-expanded={kfOpen}
                      onClick={() => setKfOpen(true)}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=180/assets/ui/expand_updated.png"
                        alt=""
                      />
                    </button>

                    <div
                      className={`bk-pdp__kf-backdrop${kfOpen ? ' is-open' : ''}`}
                      onClick={() => setKfOpen(false)}
                      aria-hidden={!kfOpen}
                    />

                    <div
                      className={`bk-pdp__kf-drawer${kfOpen ? ' is-open' : ''}`}
                      aria-hidden={!kfOpen}
                    >
                      <div className="bk-pdp__kf-inner">
                        <div className="bk-pdp__kf-scroll">
                          <div className="bk-pdp__kf-head">Key features</div>
                          {visibleKf.map((item) => (
                            <div key={item.label}>
                              <div className="bk-pdp__kf-divider" />
                              <div className="bk-pdp__kf-row">
                                <div className="bk-pdp__kf-key">{item.label}</div>
                                <div className="bk-pdp__kf-val">{item.value}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                        <button
                          type="button"
                          className="bk-pdp__kf-close"
                          aria-label="Close key features"
                          onClick={() => setKfOpen(false)}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src="https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=180/assets/ui/collapse_updated.png"
                            alt=""
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
            {gallery.length > 0 ? (
              <div className="bk-pdp__thumbs-wrap" role="region" aria-roledescription="carousel">
                {thumbCanPrev || activeIndex > 0 ? (
                  <button
                    type="button"
                    className="bk-pdp__arrow bk-pdp__arrow--prev"
                    aria-label="Previous Slide"
                    onClick={() => stepGallery(-1)}
                  >
                    <span className="bk-pdp__arrow-icon" aria-hidden="true" />
                  </button>
                ) : null}
                <div
                  ref={thumbsRef}
                  className="bk-pdp__thumbs no-scrollbar"
                  onScroll={syncThumbNav}
                >
                  {gallery.map((url, idx) => (
                    <button
                      key={url}
                      type="button"
                      className={`bk-pdp__thumb${activeIndex === idx ? ' is-active' : ''}`}
                      onClick={() => setActiveImage(url)}
                      aria-label={`Product view ${idx + 1}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" />
                    </button>
                  ))}
                </div>
                {thumbCanNext || activeIndex < gallery.length - 1 ? (
                  <button
                    type="button"
                    className="bk-pdp__arrow bk-pdp__arrow--next"
                    aria-label="Next Slide"
                    onClick={() => stepGallery(1)}
                  >
                    <span className="bk-pdp__arrow-icon" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          <section
            className="bk-pdp__details"
            aria-label="Product Details"
            data-mobile-open={showMoreDetails ? 'true' : 'false'}
          >
            <h2 className="bk-pdp__details-heading">Product Details</h2>
            {visibleDetails.map((field) => (
              <div key={field.label} className="bk-pdp__detail-row">
                <span className="bk-pdp__detail-label">{field.label}</span>
                <span className="bk-pdp__detail-value">{field.value}</span>
              </div>
            ))}
            {extraDetails.length > 0 || detailFields.length > 0 ? (
              <button
                type="button"
                className={`bk-pdp__more-btn${extraDetails.length === 0 ? ' bk-pdp__more-btn--mobile-only' : ''}`}
                onClick={() => {
                  const next = !showMoreDetails;
                  setShowMoreDetails(next);
                  if (next && typeof window !== 'undefined' && window.innerWidth >= 1021) {
                    window.scrollTo({ top: 700, behavior: 'smooth' });
                  }
                }}
              >
                <span className="bk-pdp__more-label--desktop">
                  {showMoreDetails ? 'View less details' : 'View more details'}
                </span>
                <span className="bk-pdp__more-label--mobile">
                  {t('pdp.viewDetails')}
                </span>
                <span
                  className={`bk-pdp__more-tri icon-down-triangle-small${showMoreDetails ? ' is-open' : ''}`}
                  aria-hidden="true"
                />
              </button>
            ) : null}
          </section>

          <Link
            href={product.category ? `/c/${product.category.slug}` : '/'}
            className="bk-pdp__brand-card"
          >
            <div className="bk-pdp__brand-left">
              <span className="bk-pdp__brand-logo" aria-hidden="true">
                {((typeof product.brand === 'string' ? product.brand : product.brand?.name) ||
                  product.category?.name ||
                  'T'
                )
                  .charAt(0)
                  .toUpperCase()}
              </span>
              <div className="bk-pdp__brand-copy">
                <span className="bk-pdp__brand-name">
                  {(typeof product.brand === 'string' ? product.brand : product.brand?.name) ||
                    product.category?.name ||
                    'Tapi Grocery'}
                </span>
                <span className="bk-pdp__brand-sub">Explore all products</span>
              </div>
            </div>
            <span className="bk-pdp__brand-arrow" aria-hidden="true">
              ›
            </span>
          </Link>
        </div>

        <div className="bk-pdp__right">
          <div className="bk-pdp__zoom-container">
            {zoomActive && displayedImage ? (
              <div className="bk-pdp__zoom-portal" aria-hidden="true">
                <div className="bk-pdp__zoom-viewport">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={displayedImage}
                    alt=""
                    className="bk-pdp__zoom-large"
                    style={{
                      width: LARGE_SIZE,
                      height: LARGE_SIZE,
                      transform: `translate(${-ZOOM_RATIO * lensPos.left}px, ${-ZOOM_RATIO * lensPos.top}px)`,
                    }}
                  />
                </div>
              </div>
            ) : null}
          </div>

          <nav className="bk-pdp__breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            {product.category ? (
              <>
                <Link href={`/c/${product.category.slug}`}>{product.category.name}</Link>
                <span>/</span>
              </>
            ) : null}
            <span className="bk-pdp__breadcrumb-cur">{product.name}</span>
          </nav>

          <div className="bk-pdp__mobile-eta-row" aria-hidden="true">
            <span className="bk-pdp__mobile-eta-pill">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=90/assets/eta-icons/15-mins-filled.png"
                alt=""
                width={10}
                height={10}
              />
              {etaMinutes} MINS
            </span>
            <span className="bk-pdp__mobile-rating">
              <span className="bk-pdp__mobile-stars">
                <span className="bk-pdp__mobile-star">{'\uE905'}</span>
                <span className="bk-pdp__mobile-star">{'\uE905'}</span>
                <span className="bk-pdp__mobile-star">{'\uE905'}</span>
                <span className="bk-pdp__mobile-star">{'\uE905'}</span>
                <span className="bk-pdp__mobile-star">{'\uE950'}</span>
              </span>
              <span className="bk-pdp__mobile-rating-count">(86)</span>
            </span>
          </div>

          <div className="bk-pdp__title-row">
            <h1 className="bk-pdp__name">{product.name}</h1>
            <DietaryBadge dietType={product.dietType} name={product.name} />
          </div>

          {product.variants && product.variants.length > 1 ? (
            <div>
              <div className="bk-pdp__unit-head">{t('pdp.selectUnit')}</div>
              <div className="bk-pdp__variants" aria-label={t('pdp.selectUnit')}>
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className={`bk-pdp__variant${v.id === variant?.id ? ' is-active' : ''}`}
                    onClick={() => setVariantId(v.id)}
                  >
                    <span className="bk-pdp__variant-unit">{v.weightOrSize}</span>
                    <span className="bk-pdp__variant-price">{formatInr(v.sellingPrice)}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {outOfStock ? (
            <div className="bk-pdp__oos">
              <p>Currently out of stock</p>
              {substitutes.length ? (
                <p className="bk-pdp__oos-hint">Try these similar products below</p>
              ) : null}
            </div>
          ) : null}

          <div className="bk-pdp__buy-row">
            <div className="bk-pdp__buy-info">
              <p className="bk-pdp__size">{variant?.weightOrSize || '—'}</p>
              <div className="bk-pdp__price-row">
                <span className="bk-pdp__price">{formatInr(price)}</span>
                {mrp != null && mrp > price ? (
                  <span className="bk-pdp__mrp">MRP {formatInr(mrp)}</span>
                ) : null}
                {discount > 0 ? <span className="bk-pdp__off">{discount}% OFF</span> : null}
              </div>
              <p className="bk-pdp__tax">
                <span className="bk-pdp__tax--desktop">({t('pdp.inclusiveTaxes')})</span>
                <span className="bk-pdp__tax--mobile">{t('pdp.inclusiveTaxes')}</span>
              </p>
            </div>

            {qty > 0 && line ? (
              <div className="bk-pdp__stepper" role="group" aria-label="Quantity">
                <button
                  type="button"
                  aria-label="Decrease"
                  disabled={mutating}
                  onClick={() => {
                    if (qty <= 1) void removeItem(line.id);
                    else void updateItem(line.id, qty - 1);
                  }}
                >
                  <span className="bk-pdp__stepper-icon bk-pdp__stepper-icon--minus" aria-hidden="true" />
                </button>
                <span className="bk-pdp__stepper-count">{qty}</span>
                <button
                  type="button"
                  aria-label="Increase"
                  disabled={mutating || qty >= stock}
                  onClick={() => void updateItem(line.id, qty + 1)}
                >
                  <span className="bk-pdp__stepper-icon bk-pdp__stepper-icon--plus" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="bk-pdp__add"
                onClick={onAdd}
                disabled={!variant?.id || mutating || outOfStock}
              >
                {outOfStock ? t('product.outOfStock') : t('pdp.addToCart')}
              </button>
            )}
          </div>

          <section className="bk-pdp__promises" aria-label={t('pdp.whyShop')}>
            <h2>{t('pdp.whyShop')}</h2>
            {PROMISES.map((p) => (
              <div key={p.title} className="bk-pdp__promise-row">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.icon} alt="" width={56} height={56} />
                <div>
                  <p className="bk-pdp__promise-title">{p.title}</p>
                  <p className="bk-pdp__promise-desc">{p.description}</p>
                </div>
              </div>
            ))}
          </section>
        </div>
      </div>

      {substitutes.length || related.length || fbt.length ? (
        <div className="bk-pdp-shelves">
          {substitutes.length ? (
            <ProductShelf title="Similar products" products={substitutes} />
          ) : null}
          {related.length ? (
            <ProductShelf title="Top 10 products in this category" products={related} />
          ) : null}
          {fbt.length ? (
            <ProductShelf title="People also bought" products={fbt} />
          ) : null}
        </div>
      ) : null}

      <ProductSeoSection product={product} etaMinutes={etaMinutes} />
    </div>
  );
}
