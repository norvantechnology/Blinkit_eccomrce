'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n/useI18n';
import type { MessageKey } from '@/lib/i18n/messages';
import { searchService } from '@/services/products.service';
import { useAuthStore } from '@/store/authStore';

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

type Suggestion = { id: string; text: string; slug: string };

/** SearchBar — Blinkit desktop: thin muted magnifier only (no mic / image search). */
export function SearchBar({ className }: { className?: string }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isSearchPage = pathname === '/search';
  const [tick, setTick] = useState(0);
  const [focused, setFocused] = useState(false);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [popular, setPopular] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const index = tick % PLACEHOLDER_KEYS.length;
  const prevIndex = (tick - 1 + PLACEHOLDER_KEYS.length) % PLACEHOLDER_KEYS.length;

  useEffect(() => {
    if (!isSearchPage) return;
    const initialQ =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('q') || '' : '';
    const id = window.setTimeout(() => {
      setQ(initialQ);
      setOpen(false);
      if (typeof window !== 'undefined' && window.innerWidth >= 1021) {
        inputRef.current?.focus();
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, [isSearchPage]);

  useEffect(() => {
    if (!isSearchPage || typeof window === 'undefined' || window.innerWidth < 1021) return;
    const trimmed = q.trim();
    const currentUrlQ = new URLSearchParams(window.location.search).get('q') || '';
    if (trimmed === currentUrlQ.trim()) return;
    const timer = window.setTimeout(() => {
      router.replace(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
    }, 200);
    return () => window.clearTimeout(timer);
  }, [isSearchPage, q, router]);

  useEffect(() => {
    if (focused || q) return;
    const id = window.setInterval(() => setTick((n) => n + 1), 2000);
    return () => window.clearInterval(id);
  }, [focused, q]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const loadIdlePanel = useCallback(async () => {
    try {
      const pop = await searchService.popular();
      setPopular(
        (pop.length ? pop.map((p) => p.query) : ['milk', 'bread', 'eggs', 'banana', 'chips', 'coke']).slice(
          0,
          8,
        ),
      );
    } catch {
      setPopular(['milk', 'bread', 'eggs', 'banana', 'chips', 'coke']);
    }
    if (user) {
      try {
        const rows = await searchService.recent();
        setRecent(rows.slice(0, 6));
      } catch {
        setRecent([]);
      }
    } else {
      setRecent([]);
    }
  }, [user]);

  useEffect(() => {
    if (!open) return;
    if (q.trim().length >= 2) return;
    const id = window.setTimeout(() => {
      void loadIdlePanel();
    }, 0);
    return () => window.clearTimeout(id);
  }, [open, q, loadIdlePanel]);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) {
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      searchService
        .suggestions(query)
        .then((rows) => {
          if (!cancelled) setSuggestions(rows.slice(0, 8));
        })
        .catch(() => {
          if (!cancelled) setSuggestions([]);
        });
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [q]);

  const go = (value?: string) => {
    const query = (value ?? q).trim();
    setOpen(false);
    setFocused(false);
    if (!query) {
      router.push('/search');
      return;
    }
    setQ(query);
    router.push(`/search?q=${encodeURIComponent(query)}`);
  };

  const goProduct = (slug: string) => {
    setOpen(false);
    setFocused(false);
    router.push(`/pr/${slug}`);
  };

  const visibleSuggestions = q.trim().length >= 2 ? suggestions : [];
  const showIdle = !isSearchPage && open && q.trim().length < 2;
  const showSuggest = !isSearchPage && open && q.trim().length >= 2;

  const isDesktop = () => typeof window !== 'undefined' && window.innerWidth >= 1021;

  return (
    <div className={cn('bk-search', className)} ref={rootRef}>
      <form
        className="bk-search__btn"
        role="search"
        onMouseDown={(e) => {
          if (!isSearchPage) {
            e.preventDefault();
            router.push('/search');
          }
        }}
        onSubmit={(e) => {
          e.preventDefault();
          go();
        }}
      >
        <span className="bk-search__icon" aria-hidden>
          !
        </span>
        <div className="bk-search__field">
          {!isSearchPage && !q && !focused ? (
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
            ref={inputRef}
            className="bk-search__input"
            role="combobox"
            aria-autocomplete="list"
            placeholder={isSearchPage ? 'Search for atta dal and more' : undefined}
            value={q}
            onChange={(e) => {
              const next = e.target.value;
              setQ(next);
              if (!isSearchPage && !isDesktop()) {
                setOpen(true);
              }
            }}
            onFocus={() => {
              if (!isSearchPage) {
                router.push('/search');
                return;
              }
              setFocused(true);
            }}
            aria-label="Search products"
            aria-expanded={showIdle || showSuggest}
            aria-controls="bk-search-panel"
            autoComplete="off"
          />
        </div>
        {isSearchPage && q.length > 0 ? (
          <button
            type="button"
            className="bk-search__clear"
            aria-label="Clear search"
            onClick={() => {
              setQ('');
              router.replace('/search');
              inputRef.current?.focus();
            }}
          >
            p
          </button>
        ) : null}
      </form>

      {showIdle || showSuggest ? (
        <div id="bk-search-panel" className="bk-search__panel" role="listbox">
          {showSuggest ? (
            visibleSuggestions.length ? (
              <ul className="bk-search__list">
                {visibleSuggestions.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      className="bk-search__row"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => goProduct(s.slug)}
                    >
                      <span className="bk-search__row-icon" aria-hidden>
                        ↗
                      </span>
                      <span>{s.text}</span>
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    className="bk-search__row is-all"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => go()}
                  >
                    See all results for “{q.trim()}”
                  </button>
                </li>
              </ul>
            ) : (
              <p className="bk-search__empty">No suggestions — press Enter to search</p>
            )
          ) : (
            <>
              {recent.length ? (
                <div className="bk-search__section">
                  <p className="bk-search__section-title">Recent searches</p>
                  <div className="bk-search__chips">
                    {recent.map((term) => (
                      <button
                        key={term}
                        type="button"
                        className="bk-search__chip"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => go(term)}
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              <div className="bk-search__section">
                <p className="bk-search__section-title">Popular searches</p>
                <div className="bk-search__chips">
                  {popular.map((term) => (
                    <button
                      key={term}
                      type="button"
                      className="bk-search__chip"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => go(term)}
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
