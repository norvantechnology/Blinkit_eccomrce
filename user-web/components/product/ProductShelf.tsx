'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ProductCard as ProductCardType } from '@/services/products.service';
import { ProductCard } from '@/components/product/ProductCard';
import { useI18n } from '@/lib/i18n/useI18n';

type Props = {
  id?: string;
  title: string;
  products: ProductCardType[];
  seeAllHref?: string;
};

export function ProductShelf({ id, title, products, seeAllHref }: Props) {
  const { t } = useI18n();
  const railRef = useRef<HTMLDivElement | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const syncScroll = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    syncScroll();
    const raf = window.requestAnimationFrame(syncScroll);
    window.addEventListener('resize', syncScroll);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', syncScroll);
    };
  }, [products, syncScroll]);

  if (!products?.length) return null;

  const scrollByPage = (dir: -1 | 1) => {
    const el = railRef.current;
    if (!el) return;
    const step = Math.max(360, Math.round(el.clientWidth * 0.78));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  return (
    <section className="bk-shelf" id={id}>
      <div className="bk-shelf__head">
        <h2 className="bk-shelf__title">{title}</h2>
        {seeAllHref ? (
          <Link href={seeAllHref} className="bk-shelf__see">
            {t('shelf.seeAll')}
          </Link>
        ) : null}
      </div>
      <div className="bk-shelf__rail-wrap">
        {canPrev ? (
          <button
            type="button"
            className="bk-shelf__arrow bk-shelf__arrow--prev"
            aria-label={`Previous ${title}`}
            onClick={() => scrollByPage(-1)}
          />
        ) : null}
        <div
          ref={railRef}
          className="bk-shelf__rail no-scrollbar"
          onScroll={syncScroll}
        >
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
        {canNext ? (
          <button
            type="button"
            className="bk-shelf__arrow bk-shelf__arrow--next"
            aria-label={`Next ${title}`}
            onClick={() => scrollByPage(1)}
          />
        ) : null}
      </div>
    </section>
  );
}
