'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { productsService, type Category } from '@/services/products.service';
import '@/styles/blinkit-pages.css';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    productsService
      .categories()
      .then(setCategories)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bk-cats-page">
      <h1 className="bk-cats-page__title">Categories</h1>

      {loading ? <p style={{ fontSize: 13, color: '#6b7280' }}>Loading categories…</p> : null}

      <div className="bk-cats-dir">
        {categories.map((group) => (
          <section key={group.id} className="bk-cats-dir__group">
            <Link href={`/c/${group.slug}`} className="bk-cats-dir__link bk-cats-dir__link--parent">
              {group.name}
            </Link>
            <div className="bk-cats-dir__temp">
              {(group.children || []).map((child) => (
                <Link
                  key={child.id}
                  href={`/c/${child.slug}`}
                  className="bk-cats-dir__link"
                >
                  {child.name}
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
