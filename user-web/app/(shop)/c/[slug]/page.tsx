'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import {
  productsService,
  type Category,
  type ProductCard,
} from '@/services/products.service';
import { ProductCard as Card } from '@/components/product/ProductCard';
import { CategoryGuideSection } from '@/components/product/CategoryGuideSection';
import { useI18n } from '@/lib/i18n/useI18n';
import type { MessageKey } from '@/lib/i18n/messages';
import '@/styles/blinkit-catalog.css';

export default function CategoryPage() {
  const { t } = useI18n();
  const params = useParams<{ slug: string }>();
  const routeSlug = params?.slug || '';
  const [slug, setSlug] = useState(routeSlug);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcats, setSubcats] = useState<Category[]>([]);
  const [parentSlug, setParentSlug] = useState(routeSlug);
  const [products, setProducts] = useState<ProductCard[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const cacheRef = useRef<Record<string, { products: ProductCard[]; total: number }>>({});
  const mainRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSlug(routeSlug);
  }, [routeSlug]);

  useEffect(() => {
    const onPopState = () => {
      const match = window.location.pathname.match(/^\/c\/([^/]+)/);
      if (match?.[1]) {
        setSlug(decodeURIComponent(match[1]));
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const selectSubcategory = (nextSlug: string) => {
    if (!nextSlug || nextSlug === slug) return;
    setSlug(nextSlug);
    mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `/c/${encodeURIComponent(nextSlug)}`);
    }
  };

  const parentCat = useMemo(
    () => categories.find((c) => c.slug === parentSlug) || null,
    [categories, parentSlug],
  );

  const activeSubcat = useMemo(
    () => subcats.find((s) => s.slug === slug) || null,
    [subcats, slug],
  );

  const headerTitle = useMemo(() => {
    const catKey = `cat.${slug}` as MessageKey;
    const translated = t(catKey);
    if (translated !== catKey) return translated;
    if (parentCat) return parentCat.name;
    if (activeSubcat) return activeSubcat.name;
    const hit = categories.find((c) => c.slug === slug);
    return hit?.name || slug.replace(/-/g, ' ');
  }, [activeSubcat, parentCat, categories, slug, t]);

  const railItems = useMemo(
    () => subcats.map((s) => ({ ...s, label: s.name })),
    [subcats],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const cats = await productsService.categories();
        if (!cancelled) setCategories(cats);
      } catch {
        if (!cancelled) setCategories([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Resolve L1 parent + L2 sub-categories for left rail
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!categories.length) return;
      if (subcats.some((s) => s.slug === slug)) return;

      const topMatch = categories.find((c) => c.slug === slug);
      if (topMatch) {
        setParentSlug(slug);
        if (topMatch.children && topMatch.children.length > 0) {
          setSubcats(topMatch.children);
          return;
        }
        try {
          const kids = await productsService.subcategories(slug);
          if (!cancelled) setSubcats(kids);
        } catch {
          if (!cancelled) setSubcats([]);
        }
        return;
      }

      const parentByChild = categories.find((c) => c.children?.some((k) => k.slug === slug));
      if (parentByChild) {
        setParentSlug(parentByChild.slug);
        setSubcats(parentByChild.children || []);
        return;
      }

      for (const cat of categories) {
        try {
          const kids = await productsService.subcategories(cat.slug);
          if (cancelled) return;
          if (kids.some((k) => k.slug === slug)) {
            setParentSlug(cat.slug);
            setSubcats(kids);
            return;
          }
        } catch {
          /* continue */
        }
      }
      if (!cancelled) {
        setParentSlug(slug);
        setSubcats([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug, categories]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setPage(1);
    (async () => {
      const minDelay = new Promise<void>((resolve) => {
        window.setTimeout(resolve, 400);
      });
      const cached = cacheRef.current[slug];
      if (cached) {
        await minDelay;
        if (!cancelled) {
          setProducts(cached.products);
          setTotal(cached.total);
          setLoading(false);
        }
        return;
      }
      try {
        const fetchTask = (async () => {
          let { products: list, pagination } = await productsService.list({
            category: slug,
            sort: 'newest',
            page: 1,
            limit: 150,
          });
          if (!list.length && parentSlug && parentSlug !== slug) {
            const fallback = await productsService.list({
              category: parentSlug,
              sort: 'newest',
              page: 1,
              limit: 150,
            });
            list = fallback.products;
            pagination = fallback.pagination;
          }
          return { list, pagination };
        })();
        const [{ list, pagination }] = await Promise.all([fetchTask, minDelay]);
        if (!cancelled) {
          const nextTotal = pagination?.total ?? list.length;
          cacheRef.current[slug] = { products: list, total: nextTotal };
          setProducts(list);
          setTotal(nextTotal);
        }
      } catch (e: unknown) {
        await minDelay;
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug, parentSlug]);

  const loadMore = async () => {
    if (loadingMore || products.length >= total) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const { products: more } = await productsService.list({
        category: slug,
        sort: 'newest',
        page: nextPage,
        limit: 150,
      });
      setProducts((prev) => [...prev, ...more]);
      setPage(nextPage);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="bk-plp--with-rail">
      <div className="bk-plp__top-bar">
        <h1 className="bk-plp__title">{headerTitle}</h1>
      </div>

      <div className="bk-plp__split">
        {railItems.length > 0 ? (
          <aside className="bk-plp__rail" aria-label="Categories">
            {railItems.map((item, idx) => {
              const isActive =
                item.slug === slug || (subcats.length > 0 && slug === parentSlug && idx === 0);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectSubcategory(item.slug)}
                  className={`bk-plp__rail-item${isActive ? ' is-active' : ''}`}
                  title={item.label}
                  style={{ border: 0, cursor: 'pointer' }}
                >
                  <span className="bk-plp__rail-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl || '/blinkit-parity/icons/blinkit-app-logo.svg'}
                      alt=""
                      referrerPolicy="no-referrer"
                    />
                  </span>
                  <span className="bk-plp__rail-label">{item.label}</span>
                </button>
              );
            })}
          </aside>
        ) : null}

        <div ref={mainRef} className="bk-plp__main">
          {loading ? (
            <div className="bk-plp__skeleton-wrap" aria-label="Loading products">
              {Array.from({ length: 30 }).map((_, idx) => (
                <div key={idx} className="bk-plp__skeleton" />
              ))}
            </div>
          ) : null}
          {!loading && error ? <p className="bk-plp__empty">{error}</p> : null}
          {!loading && !error && products.length === 0 ? (
            <p className="bk-plp__empty">{t('plp.empty')}</p>
          ) : null}
          {!loading ? (
            <div className="bk-plp__grid">
              {products.map((p) => (
                <Card key={p.id} product={p} />
              ))}
            </div>
          ) : null}
          {!loading && products.length < total ? (
            <div style={{ display: 'flex', justifyContent: 'center', margin: '18px 0 8px' }}>
              <button
                type="button"
                className="bk-pcard__add"
                style={{ width: 132, height: 36 }}
                onClick={() => void loadMore()}
                disabled={loadingMore}
              >
                {loadingMore ? t('plp.loading') : t('plp.loadMore')}
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <CategoryGuideSection slug={slug} />
    </div>
  );
}
