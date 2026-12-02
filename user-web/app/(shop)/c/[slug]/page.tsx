'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import {
  productsService,
  type Category,
  type ProductCard,
} from '@/services/products.service';
import { ProductCard as Card } from '@/components/product/ProductCard';
import '@/styles/blinkit-catalog.css';

export default function CategoryPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || '';
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<ProductCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const active = useMemo(
    () => categories.find((c) => c.slug === slug) || null,
    [categories, slug],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const cats = await productsService.categories();
        if (!cancelled) setCategories(cats);
        const { products: list } = await productsService.list({
          category: slug,
          limit: 48,
        });
        if (!cancelled) setProducts(list);
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return (
    <div className="bk-plp bk-plp--with-rail">
      <aside className="bk-plp__rail" aria-label="Categories">
        {categories.map((cat) => {
          const isActive = cat.slug === slug;
          return (
            <Link
              key={cat.id}
              href={`/c/${cat.slug}`}
              className={`bk-plp__rail-item${isActive ? ' is-active' : ''}`}
              title={cat.name}
            >
              <span className="bk-plp__rail-thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cat.imageUrl || ''} alt="" />
              </span>
              <span className="bk-plp__rail-label">{cat.name}</span>
            </Link>
          );
        })}
      </aside>

      <div className="bk-plp__main">
        <h1 className="bk-plp__title">{active?.name || slug.replace(/-/g, ' ')}</h1>
        {loading ? <p className="bk-plp__loading">Loading…</p> : null}
        {error ? <p className="bk-plp__empty">{error}</p> : null}
        {!loading && !error && products.length === 0 ? (
          <p className="bk-plp__empty">No products in this category yet.</p>
        ) : null}
        <div className="bk-plp__grid">
          {products.map((p) => (
            <Card key={p.id} product={p} />
          ))}
        </div>
      </div>
    </div>
  );
}
