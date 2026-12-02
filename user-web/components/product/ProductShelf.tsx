'use client';

import Link from 'next/link';
import type { ProductCard as ProductCardType } from '@/services/products.service';
import { ProductCard } from '@/components/product/ProductCard';

type Props = {
  id?: string;
  title: string;
  products: ProductCardType[];
  seeAllHref?: string;
};

export function ProductShelf({ id, title, products, seeAllHref }: Props) {
  if (!products?.length) return null;
  return (
    <section className="bk-shelf" id={id}>
      <div className="bk-shelf__head">
        <h2 className="bk-shelf__title">{title}</h2>
        {seeAllHref ? (
          <Link href={seeAllHref} className="bk-shelf__see">
            see all
          </Link>
        ) : null}
      </div>
      <div className="bk-shelf__rail no-scrollbar">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
