'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import apiClient from '@/lib/api-client';

export interface CategoryGuideData {
  category: { id: string; name: string; slug: string };
  guide: {
    title: string;
    intro: string;
    typesHeading: string;
    types: Array<{ heading: string; description: string }>;
    usesHeading: string;
    uses: Array<{
      heading: string;
      description?: string;
      bullets?: Array<{ label: string; text: string }>;
    }>;
    benefitsHeading: string;
    benefits: Array<{ heading: string; description: string }>;
    faqs: Array<{ q: string; a: string }>;
    seoTitle: string;
    seoBody: string;
    priceListTitle: string;
  };
  priceList: Array<{ id: string; name: string; slug: string; price: number }>;
  lastUpdated: string;
}

export function CategoryGuideSection({ slug }: { slug: string }) {
  const [data, setData] = useState<CategoryGuideData | null>(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    apiClient
      .get(`/categories/slug/${encodeURIComponent(slug)}/guide`)
      .then((res) => {
        if (!cancelled && res.data?.data) {
          setData(res.data.data as CategoryGuideData);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (!data?.guide) return null;
  const { guide, priceList, lastUpdated } = data;

  return (
    <section
      className="bk-plp__seo"
      aria-label={`${data.category.name} buying guide and price list`}
    >
      <h2
        style={{
          fontSize: 18,
          fontWeight: 700,
          lineHeight: '21px',
          color: '#000000',
          fontFamily: 'var(--bk-font, Okra, Helvetica, sans-serif)',
          margin: '0 0 12px',
        }}
      >
        {guide.title}
      </h2>
      {guide.intro
        .split(/\n+/)
        .filter(Boolean)
        .map((para, idx) => (
          <p key={idx} style={{ marginBottom: 10 }}>
            {para}
          </p>
        ))}

      {guide.types?.length ? (
        <div style={{ marginTop: 18 }}>
          <h3 style={{ fontSize: 14.04, fontWeight: 700, lineHeight: '18px', color: '#000000', margin: 0 }}>
            {guide.typesHeading || 'Types'}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {guide.types.map((item, idx) => (
              <div key={idx}>
                <p style={{ margin: '0 0 2px', fontWeight: 700, color: '#1f1f1f', fontSize: 12 }}>
                  {item.heading}
                </p>
                <p style={{ margin: 0 }}>{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {guide.uses?.length ? (
        <div style={{ marginTop: 18 }}>
          <h3 style={{ fontSize: 14.04, fontWeight: 700, lineHeight: '18px', color: '#000000', margin: 0 }}>
            {guide.usesHeading || 'Uses'}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {guide.uses.map((u, idx) => (
              <div key={idx}>
                <p style={{ margin: '0 0 4px', fontWeight: 700, color: '#1f1f1f', fontSize: 12 }}>
                  {u.heading}
                </p>
                {u.description ? (
                  <p style={{ margin: '0 0 6px' }}>{u.description}</p>
                ) : null}
                {u.bullets?.length ? (
                  <ul style={{ margin: 0, paddingLeft: 0, listStylePosition: 'inside', display: 'flex', flexDirection: 'column', gap: 3 }}>
                    {u.bullets.map((b, bi) => (
                      <li key={bi} style={{ color: '#666666', fontSize: 12, lineHeight: '18px' }}>
                        <strong style={{ color: '#1f1f1f' }}>{b.label}:</strong> {b.text}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {guide.benefits?.length ? (
        <div style={{ marginTop: 18 }}>
          <h3 style={{ fontSize: 14.04, fontWeight: 700, lineHeight: '18px', color: '#000000', margin: 0 }}>
            {guide.benefitsHeading || 'Benefits'}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {guide.benefits.map((b, idx) => (
              <div key={idx}>
                <p style={{ margin: '0 0 2px', fontWeight: 700, color: '#1f1f1f', fontSize: 12 }}>
                  {b.heading}
                </p>
                <p style={{ margin: 0 }}>{b.description}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {guide.faqs?.length ? (
        <div style={{ marginTop: 20 }}>
          <h3 style={{ fontSize: 14.04, fontWeight: 700, lineHeight: '18px', color: '#000000', margin: 0 }}>
            Frequently Asked Questions
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {guide.faqs.map((faq, idx) => (
              <div key={idx}>
                <p style={{ margin: '0 0 3px', fontWeight: 700, color: '#1f1f1f', fontSize: 12 }}>
                  {faq.q}
                </p>
                <p style={{ margin: 0 }}>{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div
        style={{
          margin: '5px 0 10px',
          padding: '0 5px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 28,
        }}
      >
        <div>
          <h2
            style={{
              fontSize: 18,
              fontWeight: 600,
              lineHeight: '20.7px',
              color: '#000000',
              margin: '14.94px 0 24px',
              padding: '5px 0 4px',
            }}
          >
            {guide.seoTitle}
          </h2>
          {guide.seoBody
            .split(/\n+/)
            .filter(Boolean)
            .map((para, idx) => (
              <p key={idx} style={{ margin: '0 0 4px', lineHeight: '13.8px' }}>
                {para}
              </p>
            ))}
        </div>

        <div>
          <h2
            style={{
              fontSize: 18,
              fontWeight: 600,
              lineHeight: '20.7px',
              color: '#000000',
              margin: '14.94px 0 24px',
              padding: '5px 0 4px',
            }}
          >
            {guide.priceListTitle || `${data.category.name} Price List`}
          </h2>
          {priceList.length ? (
            <>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: 12,
                  lineHeight: '13.8px',
                  margin: '0 0 4px',
                  padding: 5,
                }}
              >
                <thead>
                  <tr style={{ textAlign: 'left', color: '#000000', fontWeight: 700 }}>
                    <th style={{ padding: 1 }}>{data.category.name}</th>
                    <th style={{ padding: 1, textAlign: 'right' }}>Price</th>
                  </tr>
                </thead>
                <tbody>
                  {priceList.map((item, idx) => (
                    <tr key={item.id}>
                      <td style={{ padding: 1, color: '#000000' }}>
                        {idx + 1}.{' '}
                        <Link
                          href={`/pr/${item.slug}`}
                          style={{ color: '#0c831f', textDecoration: 'none' }}
                        >
                          {item.name}
                        </Link>
                      </td>
                      <td style={{ padding: 1, textAlign: 'right', color: '#000000', whiteSpace: 'nowrap' }}>
                        Rs.{Math.round(item.price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p style={{ margin: '10px 0 0', fontSize: 11.5, fontStyle: 'italic', color: '#666666' }}>
                This data was last updated on {lastUpdated}
              </p>
            </>
          ) : (
            <p>No products listed yet.</p>
          )}
        </div>
      </div>
    </section>
  );
}

