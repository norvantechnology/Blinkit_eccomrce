'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BRAND_ASSETS } from '@/lib/brand-assets';

interface FaqItem {
  q: string;
  a: string;
}

interface FaqCategory {
  id: string;
  title: string;
  items: FaqItem[];
}

const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: 'general',
    title: 'General',
    items: [
      {
        q: 'What is Tapi Grocery?',
        a: 'Tapi Grocery is an instant delivery service bringing groceries, fresh produce, dairy, snacks, and daily essentials to your doorstep in minutes.',
      },
      {
        q: 'What are the delivery hours?',
        a: 'We deliver from early morning until late night every day, depending on store availability in your selected area.',
      },
      {
        q: 'How do I change my delivery location?',
        a: 'Click the location selector on the home page and search for your area or select a saved address.',
      },
    ],
  },
  {
    id: 'miscellaneous',
    title: 'Miscellaneous',
    items: [
      {
        q: 'How do I apply a promo code or gift card?',
        a: 'You can redeem gift cards under Account → E-Gift Cards or apply eligible offers directly at checkout.',
      },
      {
        q: 'How can I contact customer support?',
        a: 'Open My Orders from your Account menu, select the order you need help with, and use the order support options.',
      },
    ],
  },
  {
    id: 'delivery',
    title: 'Delivery',
    items: [
      {
        q: 'How fast is delivery?',
        a: 'Most orders are delivered within 8–15 minutes from our nearest dark store once confirmed.',
      },
      {
        q: 'Are there any delivery charges?',
        a: 'Orders above the free-delivery threshold qualify for FREE delivery. A nominal delivery or handling fee may apply on smaller orders.',
      },
    ],
  },
  {
    id: 'cancellation-and-return',
    title: 'Cancellation and return',
    items: [
      {
        q: 'Can I cancel my order after placing it?',
        a: 'Orders cannot be cancelled once packed for delivery. If there is an issue with quality or missing items, you can request a refund or replacement.',
      },
      {
        q: 'How long do refunds take?',
        a: 'Approved refunds are credited to your original payment method or wallet within 2–5 business days.',
      },
    ],
  },
  {
    id: 'taxes-on-your-order',
    title: 'Taxes on your Order',
    items: [
      {
        q: 'Are product prices inclusive of GST?',
        a: 'Yes, all displayed item prices are inclusive of applicable GST and taxes.',
      },
      {
        q: 'Where can I find my GST invoice?',
        a: 'Open Account → My Orders and select any delivered order to view or download the order summary and invoice details.',
      },
    ],
  },
  {
    id: 'eternal-sbi-credit-card',
    title: 'Eternal SBI Credit Card',
    items: [
      {
        q: 'Can I pay with credit/debit cards and UPI?',
        a: 'Yes, we support UPI, credit cards, debit cards, net banking, and cash on delivery at checkout.',
      },
    ],
  },
];

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'About', href: '/info/about' },
  { label: 'Careers', href: '/info/careers' },
  { label: 'Partner', href: '/info/partner' },
  { label: 'Blog', href: '/info/blog' },
];

export default function FaqPage() {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'rgb(245, 245, 245)',
        fontFamily: 'var(--bk-font, Okra, Helvetica, sans-serif)',
      }}
    >
      {/* Blinkit FAQ corporate yellow header (header#navbar: 51px, #f8cb46) */}
      <header
        id="navbar"
        style={{
          position: 'fixed',
          inset: '0 0 auto 0',
          zIndex: 500,
          height: 51,
          backgroundColor: 'rgb(248, 203, 70)',
          padding: '0 0 0 8px',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <Link
          href="/"
          aria-label="Tapi Grocery home"
          style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BRAND_ASSETS.wordmark}
            alt="Tapi Grocery"
            style={{
              height: 40,
              width: 'auto',
              display: 'block',
              objectFit: 'contain',
              objectPosition: 'left center',
            }}
          />
        </Link>

        <nav style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center' }}>
          <ul
            className="bk-faq-nav-links"
            style={{
              display: 'flex',
              alignItems: 'center',
              listStyle: 'none',
              margin: 0,
              padding: 0,
            }}
          >
            {NAV_LINKS.map((item) => (
              <li key={item.label} style={{ margin: 0, padding: 0 }}>
                <Link
                  href={item.href}
                  style={{
                    display: 'block',
                    fontFamily: 'var(--bk-font, Okra, Helvetica, sans-serif)',
                    fontSize: 14,
                    fontWeight: 500,
                    lineHeight: '16px',
                    color: 'rgb(31, 31, 31)',
                    padding: '19px 0 16px',
                    margin: '0 12px',
                    textDecoration: 'none',
                  }}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          <Link
            href="/"
            aria-label="Menu"
            style={{
              width: 58,
              height: 50,
              padding: 18,
              margin: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: 4,
              boxSizing: 'border-box',
            }}
          >
            <span
              style={{
                width: 22,
                height: 2,
                borderRadius: 1,
                backgroundColor: 'rgb(31, 31, 31)',
                display: 'block',
              }}
            />
            <span
              style={{
                width: 22,
                height: 2,
                borderRadius: 1,
                backgroundColor: 'rgb(31, 31, 31)',
                display: 'block',
              }}
            />
            <span
              style={{
                width: 22,
                height: 2,
                borderRadius: 1,
                backgroundColor: 'rgb(31, 31, 31)',
                display: 'block',
              }}
            />
          </Link>
        </nav>
      </header>

      <main style={{ width: '100%', padding: '51px 0 1px' }}>
        <style>{`
          @media (max-width: 640px) {
            .bk-faq-nav-links { display: none !important; }
            .bk-faq-header-wrap { padding: 40px 0 16px !important; }
            .bk-faq-header-inner { padding: 0 16px !important; }
            .bk-faq-h1 { font-size: 28px !important; line-height: 34px !important; }
            .bk-faq-list { margin: 24px auto !important; padding: 0 16px !important; }
            .bk-faq-trigger { padding: 24px !important; }
            .bk-faq-cat-title { font-size: 20px !important; line-height: 23px !important; }
          }
        `}</style>
        <section className="bk-faq-header-wrap" style={{ padding: '61px 0 24px' }}>
          <div className="bk-faq-header-inner" style={{ maxWidth: 1000, margin: '0 auto', padding: '0 20px', boxSizing: 'border-box' }}>
            <h1
              className="bk-faq-h1"
              style={{
                margin: 0,
                padding: 0,
                fontFamily: "'Okra-Bold', 'Okra', Helvetica, sans-serif",
                fontSize: 40,
                fontWeight: 700,
                lineHeight: '45px',
                letterSpacing: 'normal',
                color: 'rgb(31, 31, 31)',
              }}
            >
              Frequently asked questions
            </h1>
          </div>
        </section>

        <div
          className="bk-faq-list"
          style={{
            maxWidth: 1000,
            margin: '48px auto',
            padding: '0 20px',
            boxSizing: 'border-box',
          }}
        >
          {FAQ_CATEGORIES.map((cat, idx) => {
            const isOpen = openId === cat.id;
            const isLast = idx === FAQ_CATEGORIES.length - 1;
            return (
              <section
                key={cat.id}
                style={{
                  border: '1px solid rgb(238, 238, 238)',
                  borderRadius: 8,
                  backgroundColor: 'transparent',
                  marginBottom: isLast ? 0 : 16,
                  overflow: 'hidden',
                }}
              >
                <button
                  type="button"
                  className="bk-faq-trigger"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : cat.id)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 16,
                    padding: 32,
                    border: 0,
                    background: 'transparent',
                    cursor: 'pointer',
                    textAlign: 'left',
                    boxSizing: 'border-box',
                  }}
                >
                  <span
                    className="bk-faq-cat-title"
                    style={{
                      fontFamily: 'var(--bk-font, Okra, Helvetica, sans-serif)',
                      fontSize: 28,
                      fontWeight: 700,
                      lineHeight: '33px',
                      color: 'rgb(31, 31, 31)',
                    }}
                  >
                    {cat.title}
                  </span>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden
                    style={{
                      flexShrink: 0,
                      color: 'rgb(31, 31, 31)',
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.18s ease',
                    }}
                  >
                    <path
                      d="M6 9l6 6 6-6"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>

                {isOpen ? (
                  <div
                    style={{
                      borderTop: '1px solid rgb(238, 238, 238)',
                      padding: '20px 32px 28px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 16,
                    }}
                  >
                    {cat.items.map((item) => (
                      <div key={item.q}>
                        <div
                          style={{
                            fontSize: 16,
                            fontWeight: 600,
                            lineHeight: 1.4,
                            color: 'rgb(31, 31, 31)',
                            marginBottom: 4,
                          }}
                        >
                          {item.q}
                        </div>
                        <p
                          style={{
                            margin: 0,
                            fontSize: 14,
                            fontWeight: 400,
                            lineHeight: 1.55,
                            color: 'rgb(102, 102, 102)',
                          }}
                        >
                          {item.a}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
