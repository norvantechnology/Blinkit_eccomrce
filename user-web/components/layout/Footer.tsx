'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n/useI18n';
import type { MessageKey } from '@/lib/i18n/messages';
import { BRAND_ASSETS } from '@/lib/brand-assets';
import { productsService, type Category } from '@/services/products.service';
import apiClient from '@/lib/api-client';
import '@/styles/blinkit-footer.css';

interface UsefulLinkItem {
  slug: string;
  label: string;
  column: number;
}

/** Fallback columns before initial API hydration */
const FALLBACK_USEFUL_LINKS: UsefulLinkItem[] = [
  { slug: 'blog', label: 'Blog', column: 1 },
  { slug: 'privacy', label: 'Privacy', column: 1 },
  { slug: 'terms', label: 'Terms', column: 1 },
  { slug: 'faqs', label: 'FAQs', column: 1 },
  { slug: 'security', label: 'Security', column: 1 },
  { slug: 'contact', label: 'Contact', column: 1 },
  { slug: 'partner', label: 'Partner', column: 2 },
  { slug: 'franchise', label: 'Franchise', column: 2 },
  { slug: 'seller', label: 'Seller', column: 2 },
  { slug: 'warehouse', label: 'Warehouse', column: 2 },
  { slug: 'deliver', label: 'Deliver', column: 2 },
  { slug: 'resources', label: 'Resources', column: 2 },
  { slug: 'recipes', label: 'Recipes', column: 3 },
  { slug: 'bistro', label: 'Bistro', column: 3 },
  { slug: 'district', label: 'District', column: 3 },
  { slug: 'tapi-support', label: 'Tapi Support', column: 3 },
  { slug: 'community', label: 'Community', column: 3 },
];

const SOCIAL = [
  { name: 'Facebook', src: '/blinkit-parity/icons/footer/facebook.svg' },
  { name: 'X', src: '/blinkit-parity/icons/footer/x.svg' },
  { name: 'Instagram', src: '/blinkit-parity/icons/footer/instagram.svg' },
  { name: 'LinkedIn', src: '/blinkit-parity/icons/footer/linkedin.svg' },
  { name: 'Threads', src: '/blinkit-parity/icons/footer/threads.svg' },
] as const;

function NestedColumns({ links }: { links: UsefulLinkItem[] }) {
  const columns = [1, 2, 3]
    .map((col) => links.filter((l) => l.column === col))
    .filter((col) => col.length > 0);
  return (
    <ul className="bk-footer__cols">
      {columns.map((col, idx) => (
        <li key={idx} className="bk-footer__item">
          <ul className="bk-footer__col">
            {col.map((item) => (
              <li key={item.slug} className="bk-footer__item">
                <Link href={`/info/${item.slug}`} className="bk-footer__link">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

export function Footer() {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const isSearch = pathname === '/search' || Boolean(pathname?.startsWith('/search/'));
  const [open, setOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [usefulLinks, setUsefulLinks] = useState<UsefulLinkItem[]>(FALLBACK_USEFUL_LINKS);
  const { t } = useI18n();

  useEffect(() => {
    if (isSearch) return;
    productsService
      .categories()
      .then(setCategories)
      .catch(() => {});
    apiClient
      .get('/content/useful-links')
      .then((res) => {
        const list = res.data?.data?.links as UsefulLinkItem[] | undefined;
        if (Array.isArray(list) && list.length) setUsefulLinks(list);
      })
      .catch(() => {});
  }, [isSearch]);

  if (isSearch) {
    return null;
  }

  return (
    <div className={cn('bk-footer', open && 'is-open')}>
      {isHome ? (
        <div className="bk-footer__brand">
          <div className="bk-footer__brand-title">
            <span>{t('footer.slogan')}</span>
            <span className="bk-footer__brand-heart-wrap" aria-hidden>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/blinkit-parity/icons/footer/heart.svg"
                alt=""
                width={40}
                height={40}
                data-pf="reset"
                className="spicy-tailwind tw-w-full tw-h-full tw-transition-opacity"
                style={{ transform: 'scale(1)' }}
              />
            </span>
          </div>
          <div className="bk-footer__brand-rule" aria-hidden />
          <div className="bk-footer__brand-mark" data-pf="reset">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={BRAND_ASSETS.wordmark}
              alt="tapi grocery"
              width={80}
              height={20}
              data-pf="reset"
              className="bk-footer__brand-mark-img"
            />
          </div>
        </div>
      ) : null}

      <button
        type="button"
        className="bk-footer__toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{t('footer.sloganToggle')}</span>
        <span className={cn('bk-footer__plus', open && 'is-open')} aria-hidden />
      </button>

      <div className="bk-footer__panel">
        <footer className="bk-footer__inner">
          <div className="bk-footer__links-grid hyzNyz">
            <div>
              <div className="bk-footer__heading aonOx">{t('footer.usefulLinks')}</div>
              <NestedColumns links={usefulLinks} />
            </div>

            <div>
              <div className="bk-footer__heading-row">
                <div className="bk-footer__heading aonOx">{t('footer.categories')}</div>
                <Link href="/categories" className="bk-footer__see-all">
                  {t('footer.seeAll')}
                </Link>
              </div>
              <ul className="bk-footer__cats">
                {categories.map((cat) => {
                  const catKey = `cat.${cat.slug}` as MessageKey;
                  const translated = t(catKey);
                  const label = translated !== catKey ? translated : cat.name;
                  return (
                    <li key={cat.id} className="bk-footer__item">
                      <Link href={`/c/${cat.slug}`} className="bk-footer__link">
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </footer>

        <div className="bk-footer__band">
          <div className="bk-footer__band-grid">
            <div className="bk-footer__band-item bk-footer__band-item--start">
              {t('footer.copyright')}
            </div>

            <div className="bk-footer__band-item bk-footer__band-item--center">
              <div className="bk-footer__download-title">{t('footer.downloadApp')}</div>
              <div className="bk-footer__flex bk-footer__flex--badges">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="bk-footer__badge"
                  src="https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/icons/footer/app-store.webp"
                  alt="App Store"
                  width={92}
                  height={30}
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="bk-footer__badge"
                  src="https://blinkit.com/8ed033800ea38f24c4f0.png"
                  alt="Google Play"
                  width={92}
                  height={30}
                />
              </div>
            </div>

            <div className="bk-footer__band-item bk-footer__band-item--end">
              <div className="bk-footer__flex bk-footer__flex--social">
                {SOCIAL.map((s) => (
                  <span key={s.name} className="bk-footer__social" aria-label={s.name}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.src} alt="" width={40} height={40} />
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <p className="bk-footer__disclaimer">{t('footer.disclaimer')}</p>
      </div>
    </div>
  );
}
