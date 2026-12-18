'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';
import { useI18n } from '@/lib/i18n/useI18n';
import { cn } from '@/lib/utils';
import '@/styles/blinkit-delete-account.css';

const INTRO_TEXT =
  'We i.e. "Tapi Grocery", are committed to protecting the privacy and security of your personal information. Your privacy is important to us and maintaining your trust is paramount.';

const EXTENDED_TEXT =
  'This privacy policy explains how we collect, use, process and disclose information about you. By using our website/ app/ platform and affiliated services, you consent to the terms of our privacy policy (“Privacy Policy”) in addition to our ‘Terms of Use.’ We encourage you to read this privacy policy to understand the collection, use, and disclosure of your information from time to time, to keep yourself updated with the changes and updates that we make to this policy. This privacy policy describes our privacy practices for all websites, products and services that are linked to it. However this policy does not apply to those affiliates and partners that have their own privacy policy. In such situations, we recommend that you read the privacy policy on the applicable site. Should you have any clarifications regarding this privacy policy, please write to us at info@tapigrocery.com';

export default function PrivacyPage() {
  const { t } = useI18n();
  const user = useAuthStore((s) => s.user);
  const [expanded, setExpanded] = useState(false);

  if (!user) return null;

  return (
    <div className="bk-privacy">
      {/* Section 1: Heading */}
      <div style={{ padding: '16px 0px 4px', width: '100%' }}>
        <div style={{ padding: '0px 12px 12px' }}>
          <div
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              padding: '0px 12px 12px',
            }}
          >
            <div style={{ display: 'flex', flex: 1, flexDirection: 'column', gap: 2 }}>
              <div
                style={{
                  fontFamily: 'var(--bk-font, Okra, Helvetica, sans-serif)',
                  fontSize: 17,
                  fontWeight: 800,
                  lineHeight: '19.55px',
                  color: 'rgb(31, 31, 31)',
                }}
              >
                {t('settings.privacyTitle')}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ transform: 'translateY(2px)' }}>
        {/* Section 2: Intro Paragraph */}
        <div style={{ padding: '0px 0px 2px', width: '100%' }}>
          <div style={{ padding: '0px 12px' }}>
            <div
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '0px 12px',
              }}
            >
              <div style={{ display: 'flex', flex: 1, flexDirection: 'column', gap: 2 }}>
                <div
                  style={{
                    fontFamily: 'var(--bk-font, Okra, Helvetica, sans-serif)',
                    fontSize: 12,
                    fontWeight: 400,
                    lineHeight: '13.8px',
                    color: 'rgb(79, 79, 79)',
                  }}
                >
                  {INTRO_TEXT}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Read More Button (mobile only when collapsed) */}
        {!expanded ? (
          <div className="bk-privacy__readmore-wrap" style={{ width: '100%' }}>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: 0,
                border: 0,
                borderRadius: 6,
                backgroundColor: 'transparent',
                fontFamily: 'Okra, Helvetica, sans-serif',
                fontSize: 13,
                fontWeight: 500,
                lineHeight: '14.95px',
                color: 'rgb(49, 134, 22)',
                cursor: 'pointer',
              }}
            >
              <span>{t('settings.readMore')}</span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 12,
                  height: 14.8,
                  borderRadius: 9999,
                }}
              >
                <span
                  className="icon-down-triangle-small"
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    lineHeight: '13.8px',
                    color: 'rgb(49, 134, 22)',
                  }}
                  aria-hidden="true"
                />
              </span>
            </button>
          </div>
        ) : null}

        {/* Section 4: Extended Privacy Policy Body */}
        <div
          className={cn('bk-privacy__extended', expanded && 'is-open')}
          style={{ padding: '0px 0px 2px', width: '100%', marginTop: 2 }}
        >
          <div style={{ padding: '0px 12px' }}>
            <div
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '0px 12px',
              }}
            >
              <div style={{ display: 'flex', flex: 1, flexDirection: 'column', gap: 2 }}>
                <div
                  style={{
                    fontFamily: 'var(--bk-font, Okra, Helvetica, sans-serif)',
                    fontSize: 12,
                    fontWeight: 400,
                    lineHeight: '13.8px',
                    color: 'rgb(79, 79, 79)',
                  }}
                >
                  {EXTENDED_TEXT}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 5: Request to Delete Account Card */}
      <div
        style={{
          padding: 12,
          width: '100%',
          boxSizing: 'border-box',
          transform: expanded ? 'translateY(3.5px)' : 'translateY(1.5px)',
        }}
      >
        <div style={{ width: '100%', backgroundColor: 'rgb(255, 255, 255)' }}>
          <Link
            href="/account/privacy/delete"
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              width: '100%',
              maxWidth: 710,
              height: 55.58,
              padding: 12,
              borderStyle: 'solid',
              borderWidth: 1,
              borderColor: 'rgb(232, 232, 232)',
              borderRadius: 12,
              backgroundColor: 'transparent',
              textDecoration: 'none',
              color: 'inherit',
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                display: 'flex',
                width: '100%',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  width: '100%',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  gap: 8,
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 24,
                    height: 28.59,
                    borderRadius: 9999,
                    flexShrink: 0,
                  }}
                >
                  <span
                    className="icon-trash"
                    style={{
                      fontSize: 24,
                      fontWeight: 400,
                      lineHeight: '27.6px',
                      color: 'rgb(31, 31, 31)',
                    }}
                    aria-hidden="true"
                  />
                </span>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    justifyContent: 'space-around',
                    gap: 2,
                    transform: 'translateY(-1px)',
                  }}
                >
                  <div
                    style={{
                      fontFamily: 'var(--bk-font, Okra, Helvetica, sans-serif)',
                      fontSize: 13,
                      fontWeight: 700,
                      lineHeight: '14.95px',
                      color: 'rgb(31, 31, 31)',
                    }}
                  >
                    {t('settings.deleteRequestTitle')}
                  </div>
                  <div
                    style={{
                      fontFamily: 'var(--bk-font, Okra, Helvetica, sans-serif)',
                      fontSize: 11,
                      fontWeight: 400,
                      lineHeight: '12.65px',
                      color: 'rgb(79, 79, 79)',
                    }}
                  >
                    {t('settings.deleteRequestSub')}
                  </div>
                </div>
              </div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 19,
                  height: 22.84,
                  borderRadius: 9999,
                  flexShrink: 0,
                }}
              >
                <span
                  className="icon-chevron-right"
                  style={{
                    fontSize: 19,
                    fontWeight: 400,
                    lineHeight: '21.85px',
                    color: 'rgb(31, 31, 31)',
                  }}
                  aria-hidden="true"
                />
              </span>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
