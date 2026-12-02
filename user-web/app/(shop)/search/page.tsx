'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { searchService, type ProductCard } from '@/services/products.service';
import { ProductCard as Card } from '@/components/product/ProductCard';
import '@/styles/blinkit-catalog.css';

function SearchInner() {
  const router = useRouter();
  const params = useSearchParams();
  const initial = params.get('q') || '';
  const [q, setQ] = useState(initial);
  const [products, setProducts] = useState<ProductCard[]>([]);
  const [popular, setPopular] = useState<{ query: string; count: number }[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setQ(initial);
  }, [initial]);

  useEffect(() => {
    searchService.popular().then(setPopular).catch(() => setPopular([]));
  }, []);

  useEffect(() => {
    const query = initial.trim();
    if (!query) {
      setProducts([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    searchService
      .search(query, 1, 48)
      .then((res) => {
        if (!cancelled) setProducts(res.products || []);
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initial]);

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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/blinkit-parity/icons/search-muted.svg" alt="" width={18} height={18} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder='Search for "milk"'
          autoFocus
        />
      </form>

      {!initial ? (
        <>
          <p style={{ marginTop: 20, fontWeight: 700, fontSize: 14 }}>Popular searches</p>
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
        </>
      ) : null}

      {loading ? <p className="bk-plp__loading">Searching…</p> : null}

      {!loading && initial && products.length === 0 ? (
        <p className="bk-plp__empty">No results for “{initial}”</p>
      ) : null}

      <div className="bk-plp__grid bk-search-page__grid">
        {products.map((p) => (
          <Card key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="bk-search-page"><p className="bk-plp__loading">Loading…</p></div>}>
      <SearchInner />
    </Suspense>
  );
}
