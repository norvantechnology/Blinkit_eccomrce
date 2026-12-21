'use client';

import type { ProductDetail } from '@/services/products.service';

interface ProductSeoSectionProps {
  product: ProductDetail;
  etaMinutes?: number;
}

/**
 * Blinkit-parity Product SEO & FAQ content block rendered at the bottom of PDP
 * across Mobile, Tablet, and Desktop.
 */
export function ProductSeoSection({ product, etaMinutes = 8 }: ProductSeoSectionProps) {
  const brandName = product.brand?.name || 'Tapi Grocery';
  const categoryName = product.category?.name || 'Groceries';
  const packSize = product.variants?.[0]?.weightOrSize || 'standard pack';
  const attrMap = new Map(
    (product.attributes || []).map((a) => [a.label.toLowerCase(), a.value]),
  );
  const keyFeatures = attrMap.get('key features') || attrMap.get('key_features') || '';
  const storageTips =
    product.storageInstructions ||
    attrMap.get('storage tips') ||
    attrMap.get('storage instructions') ||
    attrMap.get('storage') ||
    '';

  return (
    <section className="bk-pdp-seo" aria-label={`About ${product.name}`}>
      <h2>Buy {product.name} Online</h2>
      <p>
        {product.description?.trim()
          ? product.description.trim()
          : `Order ${product.name} (${packSize}) from ${brandName} online at Tapi Grocery and get it delivered fresh to your doorstep in ${etaMinutes} minutes. Explore quality ${categoryName.toLowerCase()} essentials at everyday low prices.`}
      </p>

      <h2>Key Features of {product.name}</h2>
      {keyFeatures.trim() ? (
        <p>{keyFeatures.trim()}</p>
      ) : (
        <ul>
          <li>Authentic {brandName} quality sourced from trusted partners.</li>
          <li>Convenient {packSize} pack ideal for everyday household use.</li>
          <li>Hygienically packed and quality-checked before dispatch.</li>
          <li>Fast {etaMinutes}-minute doorstep delivery from your nearest dark store.</li>
        </ul>
      )}

      {storageTips.trim() ? (
        <>
          <h2>Storage Instructions</h2>
          <p>{storageTips.trim()}</p>
        </>
      ) : null}

      <h2>Why Shop from Tapi Grocery?</h2>
      <p>
        Tapi Grocery brings 30,000+ daily essentials, fresh produce, dairy, snacks, and household
        products right to your doorstep in {etaMinutes} minutes with transparent pricing, direct
        brand sourcing, and reliable quality checks.
      </p>

      <h2>Frequently Asked Questions (FAQs)</h2>

      <h3>1. What is the pack size of {product.name}?</h3>
      <p>
        {product.name} is available in {packSize}
        {product.variants && product.variants.length > 1
          ? ` (with ${product.variants.length} pack options available on Tapi Grocery).`
          : '.'}
      </p>

      <h3>2. How fast will {product.name} be delivered?</h3>
      <p>
        Orders placed on Tapi Grocery are dispatched from your nearest dark store and typically
        delivered within {etaMinutes} minutes.
      </p>

      <h3>3. Is {product.name} sourced directly from {brandName}?</h3>
      <p>
        Yes, Tapi Grocery sources {categoryName.toLowerCase()} products directly from verified
        brands and authorized distributors to ensure freshness and authenticity.
      </p>
    </section>
  );
}
