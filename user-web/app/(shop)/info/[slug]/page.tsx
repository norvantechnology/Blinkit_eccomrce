'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import apiClient from '@/lib/api-client';

interface UsefulPageData {
  slug: string;
  label: string;
  title: string;
  subtitle: string;
  body: string;
}

export default function UsefulInfoPage() {
  const params = useParams<{ slug: string }>();
  const slug = String(params?.slug || '');
  const [page, setPage] = useState<UsefulPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    apiClient
      .get(`/content/useful-links/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (res.data?.data?.page) setPage(res.data.data.page as UsefulPageData);
        else setNotFound(true);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div style={{ maxWidth: 900, margin: '24px auto 48px', padding: '0 16px' }}>
      <Link
        href="/"
        style={{ display: 'inline-block', marginBottom: 16, fontSize: 13, fontWeight: 600, color: '#0c831f', textDecoration: 'none' }}
      >
        ← Back to Storefront
      </Link>

      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: '28px 32px' }}>
        {loading ? (
          <p style={{ fontSize: 14, color: '#6b7280', margin: 0 }}>Loading page…</p>
        ) : notFound || !page ? (
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 8px' }}>Page not found</h1>
            <p style={{ fontSize: 14, color: '#6b7280', margin: '0 0 16px' }}>
              This page may have been moved or disabled in Admin Settings.
            </p>
            <Link href="/categories" style={{ color: '#0c831f', fontWeight: 700, fontSize: 13 }}>
              Browse all categories →
            </Link>
          </div>
        ) : (
          <article>
            <span
              style={{
                display: 'inline-block',
                background: '#ecfdf5',
                color: '#0c831f',
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 10px',
                borderRadius: 999,
                textTransform: 'uppercase',
                marginBottom: 10,
              }}
            >
              {page.label}
            </span>
            <h1 style={{ fontSize: 26, fontWeight: 800, color: '#111827', margin: '0 0 8px' }}>
              {page.title}
            </h1>
            {page.subtitle ? (
              <p style={{ fontSize: 15, color: '#4b5563', margin: '0 0 20px', lineHeight: 1.5 }}>
                {page.subtitle}
              </p>
            ) : null}
            <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {page.body
                .split(/\n+/)
                .filter(Boolean)
                .map((para, idx) => (
                  <p key={idx} style={{ fontSize: 14, color: '#374151', lineHeight: 1.7, margin: 0 }}>
                    {para}
                  </p>
                ))}
            </div>
          </article>
        )}
      </div>
    </div>
  );
}

