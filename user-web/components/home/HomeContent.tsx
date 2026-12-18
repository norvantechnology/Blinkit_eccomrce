'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n/useI18n';
import type { MessageKey } from '@/lib/i18n/messages';
import { homeService, productsService, type HomeFeed, type ProductCard } from '@/services/products.service';
import { ProductShelf } from '@/components/product/ProductShelf';
import { RECIPES } from '@/lib/recipes';
import '@/styles/blinkit-catalog.css';

const MOBILE_CATEGORY_GROUPS: ReadonlyArray<{ titleKey: MessageKey; slugs: string[] }> = [
  {
    titleKey: 'home.group.grocery',
    slugs: [
      'fruits-vegetables',
      'dairy-bread-eggs',
      'atta-rice-dal',
      'masala-oil-more',
      'chicken-meat-fish',
      'organic-healthy-living',
      'sauces-spreads',
      'breakfast-instant-food',
    ],
  },
  {
    titleKey: 'home.group.snacks',
    slugs: [
      'cold-drinks-juices',
      'snacks-munchies',
      'sweet-tooth',
      'bakery-biscuits',
      'tea-coffee-milk-drinks',
      'paan-corner',
      'breakfast-instant-food',
      'sauces-spreads',
    ],
  },
  {
    titleKey: 'home.group.beauty',
    slugs: [
      'personal-care',
      'baby-care',
      'pharma-wellness',
      'organic-healthy-living',
    ],
  },
  {
    titleKey: 'home.group.household',
    slugs: [
      'cleaning-essentials',
      'home-office',
      'pet-care',
      'dairy-bread-eggs',
    ],
  },
];

const S3_CATALOG_BASE = 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog';

const MOBILE_STORES: ReadonlyArray<{ titleKey: MessageKey; href: string; img: string; bg: string }> = [
  { titleKey: 'home.store.pet', href: '/c/pet-care', img: `${S3_CATALOG_BASE}/c-pet-care.png`, bg: '#fff3d6' },
  { titleKey: 'home.store.beauty', href: '/c/personal-care', img: `${S3_CATALOG_BASE}/c-personal-care.png`, bg: '#fce8f3' },
  { titleKey: 'home.store.print', href: '/c/print-store', img: `${S3_CATALOG_BASE}/c-print-store.jpg`, bg: '#e8f1ff' },
  { titleKey: 'home.store.pharma', href: '/c/pharma-wellness', img: `${S3_CATALOG_BASE}/c-pharma-wellness.png`, bg: '#e6f9ef' },
  { titleKey: 'home.store.baby', href: '/c/baby-care', img: `${S3_CATALOG_BASE}/c-baby-care.png`, bg: '#eaf6ff' },
  { titleKey: 'home.store.home', href: '/c/home-office', img: `${S3_CATALOG_BASE}/c-home-office.png`, bg: '#f3efff' },
];

const COOKING_IDEAS = RECIPES.map((r) => ({
  title: r.title,
  img: r.img,
  href: `/recipe/${r.slug}`,
}));

const CLEAN_HOME_CARDS: ReadonlyArray<{ titleKey: MessageKey; img: string; href: string }> = [
  { titleKey: 'home.clean.surface', img: `${S3_CATALOG_BASE}/clean-surface.png`, href: '/c/cleaning-essentials' },
  { titleKey: 'home.clean.tools', img: `${S3_CATALOG_BASE}/clean-tools.png`, href: '/c/cleaning-essentials' },
  { titleKey: 'home.clean.trash', img: `${S3_CATALOG_BASE}/clean-trash.png`, href: '/c/cleaning-essentials' },
  { titleKey: 'home.clean.gadgets', img: `${S3_CATALOG_BASE}/clean-gadgets.png`, href: '/c/cleaning-essentials' },
];

function resolveLocalPromoImage(url: string): string {
  if (url.includes('pharmacy-WEB')) return `${S3_CATALOG_BASE}/b-promo-pharmacy.jpg`;
  if (url.includes('pet_crystal_WEB')) return `${S3_CATALOG_BASE}/b-promo-pet.png`;
  if (url.includes('baby_crystal_WEB')) return `${S3_CATALOG_BASE}/b-promo-baby.png`;
  return url;
}

function formatCategoryTwoLines(_slug: string, name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length <= 1) return name;
  const ampIdx = words.findIndex((w) => w === '&' || w.toLowerCase() === 'and');
  if (ampIdx === 1 && words.length === 3) {
    return `${words.slice(0, 2).join(' ')}\n${words[2]}`;
  }
  const mid = Math.ceil(words.length / 2);
  return `${words.slice(0, mid).join(' ')}\n${words.slice(mid).join(' ')}`;
}

export function HomeContent() {
  const { t } = useI18n();
  const [feed, setFeed] = useState<HomeFeed | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hotDeals, setHotDeals] = useState<ProductCard[]>([]);
  const [freshNeeds, setFreshNeeds] = useState<ProductCard[]>([]);
  const [snackAway, setSnackAway] = useState<ProductCard[]>([]);
  const [dailyProducts, setDailyProducts] = useState<ProductCard[]>([]);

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
    Promise.allSettled([
      productsService.list({ sort: 'discount', limit: 10 }),
      productsService.list({ category: 'fruits-vegetables', limit: 10 }),
      productsService.list({ category: 'snacks-munchies', limit: 10 }),
      productsService.list({ category: 'dairy-bread-eggs', limit: 10 }),
    ]).then(([hot, fresh, snack, daily]) => {
      if (cancelled) return;
      if (hot.status === 'fulfilled') setHotDeals(hot.value.products || []);
      if (fresh.status === 'fulfilled') setFreshNeeds(fresh.value.products || []);
      if (snack.status === 'fulfilled') setSnackAway(snack.value.products || []);
      if (daily.status === 'fulfilled') setDailyProducts(daily.value.products || []);
    });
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
        {/*
          Same-to-same Blinkit hero: one official creative (copy + produce + Shop Now).
          Whole banner is the CTA so Shop Now behaves as a real button/link.
        */}
        <Link
          href={hero?.linkUrl && hero.linkUrl !== '/#categories' ? hero.linkUrl : '/c/fruits-vegetables'}
          className="bk-home__hero-banner"
          aria-label={t('home.shopNow')}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={
              hero?.imageUrl
                ? hero.imageUrl.startsWith('/catalog/') && !hero.imageUrl.includes('?')
                  ? `${hero.imageUrl}?v=6`
                  : hero.imageUrl
                : `${S3_CATALOG_BASE}/b-hero-essentials.jpg?v=6`
            }
            alt={hero?.title || t('home.heroTitle')}
            className="bk-home__hero-img"
            width={2636}
            height={509}
          />
        </Link>
      </section>

      {promos.length ? (
        <section className="bk-home__promos no-scrollbar" aria-label="Promotions">
          {promos.map((banner) => (
            <article key={banner.id} className="bk-home__promo">
              <Link
                href={banner.linkUrl || '/c/pharma-wellness'}
                className="bk-home__promo-link"
                aria-label={banner.title}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveLocalPromoImage(banner.imageUrl)}
                  alt={banner.title}
                  className="bk-home__promo-img"
                  width={1080}
                  height={627}
                />
              </Link>
            </article>
          ))}
        </section>
      ) : null}

      <section id="categories" className="bk-home__cats scroll-mt-24">
        {categories.map((cat) => {
          const catKey = `cat.${cat.slug}` as MessageKey;
          const translated = t(catKey);
          const catName = translated !== catKey ? translated : cat.name;
          return (
            <Link
              key={cat.id}
              href={`/c/${cat.slug}`}
              className="bk-home__cat"
              title={catName}
            >
              <span className="bk-home__cat-tile">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    cat.imageUrl?.startsWith('/catalog/') && !cat.imageUrl.includes('?')
                      ? `${cat.imageUrl}?v=2`
                      : cat.imageUrl || ''
                  }
                  alt=""
                />
              </span>
              <span className="bk-home__cat-label">{formatCategoryTwoLines(cat.slug, catName)}</span>
            </Link>
          );
        })}
      </section>

      {/* Mobile iPhone-16 grouped categories (Grocery & Kitchen, Snacks & Drinks, Beauty & Household) */}
      {categories.length ? (
        <div className="bk-home__cats-mobile">
          {MOBILE_CATEGORY_GROUPS.map((grp) => {
            const bySlug = new Map(categories.map((c) => [c.slug, c]));
            const groupCats = grp.slugs
              .map((slug) => bySlug.get(slug))
              .filter((c): c is NonNullable<typeof c> => Boolean(c));
            if (!groupCats.length) return null;
            const grpTitle = t(grp.titleKey);
            return (
              <section key={grp.titleKey} className="bk-home__mgroup">
                <h2 className="bk-home__mgroup-title">{grpTitle}</h2>
                <div className="bk-home__mgroup-grid">
                  {groupCats.map((cat) => {
                    const catKey = `cat.${cat.slug}` as MessageKey;
                    const translated = t(catKey);
                    const catName = translated !== catKey ? translated : cat.name;
                    return (
                      <Link key={cat.id} href={`/c/${cat.slug}`} className="bk-home__cat" title={catName}>
                        <span className="bk-home__cat-tile">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={
                              cat.imageUrl?.startsWith('/catalog/') && !cat.imageUrl.includes('?')
                                ? `${cat.imageUrl}?v=2`
                                : cat.imageUrl || ''
                            }
                            alt=""
                          />
                        </span>
                        <span className="bk-home__cat-label">
                          {formatCategoryTwoLines(cat.slug, catName)}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
          <section className="bk-home__mgroup" aria-label={t('home.shopByStore')}>
            <h2 className="bk-home__mgroup-title">{t('home.shopByStore')}</h2>
            <div className="bk-home__mstore-row no-scrollbar">
              {MOBILE_STORES.map((st) => {
                const stTitle = t(st.titleKey);
                return (
                  <Link
                    key={st.titleKey}
                    href={st.href}
                    className="bk-home__mstore-card"
                  >
                    <span className="bk-home__mstore-box" style={{ backgroundColor: st.bg }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={st.img} alt="" className="bk-home__mstore-img" />
                    </span>
                    <span className="bk-home__mstore-title">{stTitle}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      ) : null}

      {error ? <p className="bk-plp__empty">{error}</p> : null}

      {!feed && !error ? <p className="bk-plp__loading">{t('home.loadingProducts')}</p> : null}

      <div className="bk-home__mobile-shelves">
        {hotDeals.length ? (
          <ProductShelf
            id="mobile-hot-deals"
            title={t('home.hotDeals')}
            seeAllHref="/c/fruits-vegetables"
            products={hotDeals}
          />
        ) : null}
        {freshNeeds.length ? (
          <ProductShelf
            id="mobile-fresh-needs"
            title={t('home.dailyFresh')}
            seeAllHref="/c/fruits-vegetables"
            products={freshNeeds}
          />
        ) : null}
        {snackAway.length ? (
          <ProductShelf
            id="mobile-snack-it-away"
            title={t('home.snackAway')}
            seeAllHref="/c/snacks-munchies"
            products={snackAway}
          />
        ) : null}
        {dailyProducts.length ? (
          <ProductShelf
            id="mobile-daily-products"
            title={t('home.dailyProducts')}
            seeAllHref="/c/dairy-bread-eggs"
            products={dailyProducts}
          />
        ) : null}
      </div>

      {shelves.map((shelf) => {
        const shelfKey = `cat.${shelf.id}` as MessageKey;
        const translatedShelf = t(shelfKey);
        const shelfTitle = translatedShelf !== shelfKey ? translatedShelf : shelf.title;
        return (
          <ProductShelf
            key={shelf.id}
            id={shelf.id}
            title={shelfTitle}
            products={shelf.products}
            seeAllHref={`/c/${shelf.id}`}
          />
        );
      })}

      <div className="bk-home__mobile-shelves">
        <section className="bk-home__cooking" aria-label={t('home.cookingIdeas')}>
          <div className="bk-home__cooking-head">
            <h2 className="bk-home__cooking-title">{t('home.cookingIdeas')}</h2>
            <Link href="/cooking-ideas" className="bk-home__cooking-seeall">
              {t('shelf.seeAll')}
            </Link>
          </div>
          <div className="bk-home__cooking-row no-scrollbar">
            {COOKING_IDEAS.map((item) => (
              <Link key={item.title} href={item.href} className="bk-home__cooking-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.img} alt={item.title} className="bk-home__cooking-img" />
                <span className="bk-home__cooking-name">{item.title}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="bk-home__clean-home" aria-label="A clean and germ-free home">
          <Link href="/c/cleaning-essentials" className="bk-home__clean-top-link">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${S3_CATALOG_BASE}/clean-home-top.png`}
              alt="A clean and germ-free home - Essentials to keep dust and dirt away"
              className="bk-home__clean-top"
            />
          </Link>
          <div className="bk-home__clean-grid">
            {CLEAN_HOME_CARDS.map((card) => {
              const cardTitle = t(card.titleKey);
              return (
                <Link key={card.titleKey} href={card.href} className="bk-home__clean-card">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={card.img} alt={cardTitle} className="bk-home__clean-img" />
                  <span className="bk-home__clean-label">{cardTitle}</span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
