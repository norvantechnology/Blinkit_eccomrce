'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { searchService, type ProductCard } from '@/services/products.service';
import { ProductCard as Card } from '@/components/product/ProductCard';
import { useAuthStore } from '@/store/authStore';
import { useI18n } from '@/lib/i18n/useI18n';
import '@/styles/blinkit-catalog.css';
import '@/styles/blinkit-iconfont.css';

const SEARCH_SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'discount', label: 'Discount' },
  { value: 'name', label: 'Name A–Z' },
];

function SearchInner() {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const initial = params.get('q') || '';
  const [q, setQ] = useState(initial);
  const [sort, setSort] = useState('relevance');
  const [products, setProducts] = useState<ProductCard[]>([]);
  const [popular, setPopular] = useState<{ query: string; count: number }[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<{ id: string; text: string; slug: string }[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setQ(initial), 0);
    return () => window.clearTimeout(id);
  }, [initial]);

  useEffect(() => {
    searchService.popular().then(setPopular).catch(() => setPopular([]));
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    searchService
      .recent()
      .then((rows) => {
        if (!cancelled) setRecent(rows.slice(0, 8));
      })
      .catch(() => {
        if (!cancelled) setRecent([]);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    const query = q.trim();
    if (query === initial.trim()) return;
    const timer = window.setTimeout(() => {
      if (query.length >= 2) {
        router.replace(`/search?q=${encodeURIComponent(query)}`);
      } else if (query.length === 0 && initial) {
        router.replace('/search');
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [q, initial, router]);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2 || initial) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      searchService
        .suggestions(query)
        .then((rows) => {
          if (!cancelled) setSuggestions(rows.slice(0, 8));
        })
        .catch(() => {
          if (!cancelled) setSuggestions([]);
        });
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [q, initial]);

  useEffect(() => {
    const query = initial.trim();
    if (!query) return;
    let cancelled = false;
    const id = window.setTimeout(() => {
      if (!cancelled) setLoading(true);
    }, 0);
    searchService
      .search(query, 1, 48, sort)
      .then((res) => {
        if (!cancelled) setProducts(res.products || []);
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      })
      .finally(() => {
        window.clearTimeout(id);
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [initial, sort]);

  const visibleRecent = user ? recent : [];
  const visibleSuggestions = !initial && q.trim().length >= 2 ? suggestions : [];
  const visibleProducts = initial.trim() ? products : [];

  const submit = (value: string) => {
    const next = value.trim();
    router.push(next ? `/search?q=${encodeURIComponent(next)}` : '/search');
  };

  return (
    <div className="bk-search-page">
      <form
        className="bk-search-page__form"
        onSubmit={(e) => {
          e.preventDefault();
          submit(q);
        }}
      >
        <button
          type="button"
          className="bk-search-page__back"
          aria-label="Back"
          onClick={() => router.back()}
        >
          &amp;
        </button>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('search.placeholder')}
          autoFocus
        />
        {q ? (
          <button
            type="button"
            className="bk-search-page__clear"
            aria-label="Clear search"
            onClick={() => {
              setQ('');
              if (initial) router.replace('/search');
            }}
          >
            ×
          </button>
        ) : null}
      </form>

      {visibleSuggestions.length ? (
        <ul className="bk-search-page__suggest">
          {visibleSuggestions.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => router.push(`/pr/${s.slug}`)}>
                {s.text}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {!initial ? (
        <div className="bk-search-page__idle">
          {visibleRecent.length ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <p className="bk-search-page__heading">{t('search.recent')}</p>
                <button
                  type="button"
                  className="bk-cart-item__link"
                  onClick={() => {
                    setRecent([]);
                    void searchService.clearRecent().catch(() => {});
                  }}
                >
                  {t('search.clear')}
                </button>
              </div>
              <div className="bk-search-page__chips">
                {visibleRecent.map((term) => (
                  <button
                    key={term}
                    type="button"
                    className="bk-search-page__chip"
                    onClick={() => submit(term)}
                  >
                    {term}
                  </button>
                ))}
              </div>
            </>
          ) : null}
          <p className="bk-search-page__heading">{t('search.popular')}</p>
          <div className="bk-search-page__chips">
            {(popular.length
              ? popular.map((p) => p.query)
              : ['milk', 'bread', 'eggs', 'banana', 'chips', 'coke']
            ).map((term) => (
              <button
                key={term}
                type="button"
                className="bk-search-page__chip"
                onClick={() => submit(term)}
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {initial && visibleProducts.length > 0 ? (
        <div className="bk-plp__header" style={{ marginTop: 12 }}>
          <span className="bk-search-page__heading" style={{ margin: 0 }}>
            {t('search.showing', { q: initial })}
          </span>
          <label className="bk-plp__sort">
            <span>{t('search.sort')}</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              {SEARCH_SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}

      {loading ? <p className="bk-plp__loading">{t('search.searching')}</p> : null}

      {!loading && initial && visibleProducts.length === 0 ? (
        <p className="bk-plp__empty">No results for “{initial}”</p>
      ) : null}

      <div className="bk-plp__grid bk-search-page__grid">
        {visibleProducts.map((p) => (
          <Card key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="bk-search-page">
          <p className="bk-plp__loading">Loading…</p>
        </div>
      }
    >
      <SearchInner />
    </Suspense>
  );
}
