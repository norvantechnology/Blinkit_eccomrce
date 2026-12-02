'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n/useI18n';
import type { MessageKey } from '@/lib/i18n/messages';

const PLACEHOLDER_KEYS: MessageKey[] = [
  'search.p0',
  'search.p1',
  'search.p2',
  'search.p3',
  'search.p4',
  'search.p5',
  'search.p6',
  'search.p7',
];

/** SearchBar - Blinkit ZIGuc / fgHDQx (46px, radius 12, gap 8). */
export function SearchBar({ className }: { className?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [tick, setTick] = useState(0);
  const [focused, setFocused] = useState(false);
  const [q, setQ] = useState('');
  const index = tick % PLACEHOLDER_KEYS.length;
  const prevIndex = (tick - 1 + PLACEHOLDER_KEYS.length) % PLACEHOLDER_KEYS.length;

  useEffect(() => {
    if (focused || q) return;
    const id = window.setInterval(() => setTick((n) => n + 1), 2000);
    return () => window.clearInterval(id);
  }, [focused, q]);

  const go = (value?: string) => {
    const query = (value ?? q).trim();
    if (!query) {
      router.push('/search');
      return;
    }
    router.push(`/search?q=${encodeURIComponent(query)}`);
  };

  return (
    <div className={cn('bk-search', className)}>
      <form
        className="bk-search__btn"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          go();
        }}
        onClick={() => {
          if (!focused) {
            /* allow typing in place */
          }
        }}
      >
        <span className="bk-search__icon">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/blinkit-parity/icons/search-muted.svg" alt="" width={20} height={20} aria-hidden />
        </span>
        <div className="bk-search__field">
          {!q && !focused ? (
            <span className="bk-search__placeholder" aria-hidden>
              {tick > 0 && (
                <span key={`out-${tick}`} className="bk-search__hint bk-search__hint--out">
                  {t(PLACEHOLDER_KEYS[prevIndex])}
                </span>
              )}
              <span
                key={`in-${tick}`}
                className={cn('bk-search__hint', tick > 0 && 'bk-search__hint--in')}
              >
                {t(PLACEHOLDER_KEYS[index])}
              </span>
            </span>
          ) : null}
          <input
            className="bk-search__input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            aria-label="Search products"
            autoComplete="off"
          />
        </div>
      </form>
    </div>
  );
}
