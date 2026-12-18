'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { productsService, type Category } from '@/services/products.service';
import { useI18n } from '@/lib/i18n/useI18n';
import type { MessageKey } from '@/lib/i18n/messages';
import '@/styles/blinkit-pages.css';

export default function CategoriesPage() {
  const { t } = useI18n();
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
      <h1 className="bk-cats-page__title">{t('footer.categories')}</h1>

      {loading ? <p style={{ fontSize: 13, color: '#6b7280' }}>{t('plp.loadingCategories')}</p> : null}

      <div className="bk-cats-dir">
        {categories.map((group) => {
          const catKey = `cat.${group.slug}` as MessageKey;
          const translated = t(catKey);
          const groupLabel = translated !== catKey ? translated : group.name;
          return (
            <section key={group.id} className="bk-cats-dir__group">
              <Link href={`/c/${group.slug}`} className="bk-cats-dir__link bk-cats-dir__link--parent">
                {groupLabel}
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
          );
        })}
      </div>
    </div>
  );
}
