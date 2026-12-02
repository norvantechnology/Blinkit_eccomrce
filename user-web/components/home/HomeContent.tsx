'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n/useI18n';
import { homeService, type HomeFeed } from '@/services/products.service';
import { ProductShelf } from '@/components/product/ProductShelf';
import '@/styles/blinkit-catalog.css';

const CAT_PASTELS = [
  '#FFF4E0',
  '#E8F3FC',
  '#EAF7EA',
  '#E6F6FB',
  '#FFF6E4',
  '#FDECF1',
  '#F4EAF8',
  '#FFF3E4',
  '#F3EEEA',
  '#FBEDE8',
  '#FFF7E3',
  '#FDECEC',
  '#FDE8EF',
  '#EAF6EA',
  '#E8F1FC',
  '#E4F6F8',
  '#EEF0F8',
  '#F3EAF8',
  '#E6F4F2',
  '#FFF3E0',
];

const PROMO_FALLBACK_BG = ['#0D7377', '#F5C518', '#9B8EC2', '#2563EB'];

export function HomeContent() {
  const { t } = useI18n();
  const [feed, setFeed] = useState<HomeFeed | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await homeService.feed();
        if (!cancelled) setFeed(data);
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load feed');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const hero = feed?.banners?.hero?.[0];
  const promos = feed?.banners?.promos ?? [];
  const categories = feed?.categories ?? [];
  const shelves = feed?.shelves ?? [];

  return (
    <div className="bk-page bk-page--home">
      <section className="bk-home__hero">
        <div className="bk-home__hero-inner">
          <div className="min-w-0 flex-1 lg:max-w-[46%]">
            <h1 className="bk-home__hero-title">
              {hero?.title || t('home.heroTitle')}
            </h1>
            <p className="bk-home__hero-sub">{hero?.subtitle || t('home.heroSub')}</p>
            <Link href="/#categories" className="bk-home__hero-cta">
              {t('home.shopNow')}
            </Link>
          </div>
          <div className="w-full shrink-0 overflow-hidden rounded-2xl lg:w-[48%]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={
                hero?.imageUrl ||
                'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=720/layout-engine/2022-05/Slice-3_1.png'
              }
              alt=""
              className="h-[148px] w-full object-cover sm:h-[200px] lg:h-[220px]"
            />
          </div>
        </div>
      </section>

      <section className="bk-home__promos no-scrollbar">
        {promos.length
          ? promos.map((banner, i) => {
              const bg = PROMO_FALLBACK_BG[i % PROMO_FALLBACK_BG.length];
              // Blinkit promo creatives already include title/CTA art — show full-bleed image only.
              return (
                <article key={banner.id} className="bk-home__promo" style={{ backgroundColor: bg }}>
                  <Link
                    href={banner.linkUrl || '/c/pharma-wellness'}
                    className="bk-home__promo-link"
                    aria-label={banner.title}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={banner.imageUrl} alt={banner.title} className="bk-home__promo-img" />
                  </Link>
                </article>
              );
            })
          : null}
      </section>

      <section id="categories" className="bk-home__cats scroll-mt-24">
        {categories.map((cat, i) => (
          <Link
            key={cat.id}
            href={`/c/${cat.slug}`}
            className="bk-home__cat"
            title={cat.name}
          >
            <span
              className="bk-home__cat-tile"
              style={{ backgroundColor: CAT_PASTELS[i % CAT_PASTELS.length] }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cat.imageUrl || ''} alt="" />
            </span>
            <span className="bk-home__cat-label">{cat.name}</span>
          </Link>
        ))}
      </section>

      {error ? <p className="bk-plp__empty">{error}</p> : null}

      {!feed && !error ? <p className="bk-plp__loading">Loading products…</p> : null}

      {shelves.map((shelf) => (
        <ProductShelf
          key={shelf.id}
          id={shelf.id}
          title={shelf.title}
          products={shelf.products}
          seeAllHref={
            shelf.id === 'dairy-bread-eggs'
              ? '/c/dairy-bread-eggs'
              : shelf.id === 'snacks-munchies'
                ? '/c/snacks-munchies'
                : shelf.id === 'cold-drinks-juices'
                  ? '/c/cold-drinks-juices'
                  : '/search'
          }
        />
      ))}
    </div>
  );
}
