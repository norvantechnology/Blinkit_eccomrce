'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { searchService, type ProductCard } from '@/services/products.service';
import { ProductCard as Card } from '@/components/product/ProductCard';
import { useAuthStore } from '@/store/authStore';
import { useI18n } from '@/lib/i18n/useI18n';
import { useVoiceSearch } from '@/lib/use-voice-search';
import { clearLocalRecent, readLocalRecent, saveLocalRecent } from '@/lib/recent-searches';
import { VoiceSearchModal } from '@/components/layout/VoiceSearchModal';
import '@/styles/blinkit-catalog.css';
import '@/styles/blinkit-iconfont.css';

const SEARCH_SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'discount', label: 'Discount' },
  { value: 'name', label: 'Name A–Z' },
];

function renderSuggestionText(text: string, term: string) {
  const clean = term.trim();
  if (!clean) return text;
  const idx = text.toLowerCase().indexOf(clean.toLowerCase());
  if (idx === -1) return text;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + clean.length);
  const after = text.slice(idx + clean.length);
  return (
    <>
      {before}
      <span className="is-match">{match}</span>
      {after}
    </>
  );
}

function SearchInner() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const initial = params.get('q') || '';
  const isLiveTyping = params.get('live') === '1';
  const [q, setQ] = useState(initial);
  const [sort, setSort] = useState('relevance');
  const [products, setProducts] = useState<ProductCard[]>([]);
  const [popular, setPopular] = useState<{ query: string; count: number }[]>([]);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    setRecent(readLocalRecent());
  }, []);
  const [suggestions, setSuggestions] = useState<{ id: string; text: string; slug: string; image?: string | null }[]>([]);
  const [querySuggestions, setQuerySuggestions] = useState<{ id: string; text: string; slug: string; image?: string | null }[]>([]);
  const [correctedQuery, setCorrectedQuery] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setQ(initial), 0);
    return () => window.clearTimeout(id);
  }, [initial]);

  useEffect(() => {
    searchService.popular().then(setPopular).catch(() => setPopular([]));
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    searchService
      .recent()
      .then((rows) => {
        if (cancelled) return;
        const merged = [...readLocalRecent()];
        for (const r of rows) {
          if (!merged.some((item) => item.toLowerCase() === r.toLowerCase())) {
            merged.push(r);
          }
        }
        setRecent(merged.slice(-10));
      })
      .catch(() => {
        if (!cancelled) setRecent(readLocalRecent());
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    const query = q.trim();
    if (query === initial.trim()) return;
    const timer = window.setTimeout(() => {
      if (query.length >= 2) {
        router.replace(`/search?q=${encodeURIComponent(query)}&live=1`);
      } else if (query.length === 0 && initial) {
        router.replace('/search');
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [q, initial, router]);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2 || initial) return;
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
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [q, initial]);

  useEffect(() => {
    const query = initial.trim();
    if (!query) return;
    let cancelled = false;
    const id = window.setTimeout(() => {
      if (!cancelled) setLoading(true);
    }, 0);
    if (!isLiveTyping) {
      setRecent(saveLocalRecent(query));
    }
    searchService
      .search(query, 1, 48, sort, !isLiveTyping)
      .then((res) => {
        if (cancelled) return;
        setProducts(res.products || []);
        const nextCorrected = res.correctedQuery || null;
        setCorrectedQuery(nextCorrected);
        if (isLiveTyping) {
          const suggestTerm = nextCorrected || query;
          searchService
            .suggestions(suggestTerm)
            .then((rows) => {
              if (!cancelled) setQuerySuggestions(rows.slice(0, 5));
            })
            .catch(() => {
              if (!cancelled) setQuerySuggestions([]);
            });
        } else {
          setQuerySuggestions([]);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setProducts([]);
          setCorrectedQuery(null);
          setQuerySuggestions([]);
        }
      })
      .finally(() => {
        window.clearTimeout(id);
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [initial, isLiveTyping, sort]);

  const visibleRecent = recent;
  const visibleSuggestions = !initial && q.trim().length >= 2 ? suggestions : [];
  const visibleProducts = initial.trim() ? products : [];

  const submit = (value: string) => {
    const next = value.trim();
    setQ(next);
    setQuerySuggestions([]);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('bk-search-sync', { detail: next }));
    }
    if (next) setRecent(saveLocalRecent(next));
    router.replace(next ? `/search?q=${encodeURIComponent(next)}` : '/search');
  };

  const [voiceOpen, setVoiceOpen] = useState(false);

  const voice = useVoiceSearch({
    locale,
    onInterim: (text) => setQ(text),
    onResult: (text) => {
      setQ(text);
      setVoiceOpen(false);
      submit(text);
    },
  });

  return (
    <div className="bk-search-page">
      <form
        className="bk-search-page__form"
        onSubmit={(e) => {
          e.preventDefault();
          submit(q);
        }}
      >
        <button
          type="button"
          className="bk-search-page__back"
          aria-label="Back"
          onClick={() => {
            if (typeof window !== 'undefined' && window.history.length > 1) {
              router.back();
            } else {
              router.push('/');
            }
          }}
        >
          &amp;
        </button>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('search.placeholder')}
          autoFocus
        />
        {q ? (
          <button
            type="button"
            className="bk-search-page__clear"
            aria-label="Clear search"
            onClick={() => {
              setQ('');
              if (initial) router.replace('/search');
            }}
          >
            ×
          </button>
        ) : null}
        <button
          type="button"
          className={`bk-search__mic${voice.listening ? ' is-listening' : ''}`}
          aria-label={voice.listening ? 'Stop voice search' : 'Voice search'}
          title={voice.listening ? 'Listening… click to stop' : 'Search by voice'}
          onClick={() => {
            setVoiceOpen(true);
            voice.start();
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" x2="12" y1="19" y2="22" />
          </svg>
        </button>
      </form>
      <VoiceSearchModal
        open={voiceOpen}
        listening={voice.listening}
        speaking={voice.speaking}
        transcript={voice.transcript}
        error={voice.error}
        onRetry={() => voice.start()}
        onClose={() => {
          voice.stop();
          voice.clearError();
          setVoiceOpen(false);
        }}
      />

      {visibleSuggestions.length ? (
        <ul className="bk-search-page__suggest">
          {visibleSuggestions.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => router.push(`/pr/${s.slug}`)}>
                {s.text}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {!initial ? (
        <div className="bk-search-page__idle">
          <div className="bk-search-page__recent-box">
            {visibleRecent.length ? (
              <>
                <div className="bk-search-page__recent-head">
                  <p className="bk-search-page__recent-title">Recent searches</p>
                  <button
                    type="button"
                    className="bk-search-page__recent-clear"
                    onClick={() => {
                      clearLocalRecent();
                      setRecent([]);
                      if (user) {
                        void searchService.clearRecent().catch(() => {});
                      }
                    }}
                  >
                    clear
                  </button>
                </div>
                <div className="bk-search-page__recent-chips">
                  {visibleRecent.map((term) => (
                    <button
                      key={term}
                      type="button"
                      className="bk-search-page__recent-chip"
                      onClick={() => submit(term)}
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </>
            ) : null}

            <div className="bk-search-page__popular-wrap">
              <div className="bk-search-page__recent-head">
                <p className="bk-search-page__recent-title">Popular searches</p>
              </div>
              <div className="bk-search-page__recent-chips">
                {(popular.length
                  ? popular.map((p) => p.query)
                  : ['milk', 'bread', 'eggs', 'banana', 'chips', 'coke']
                )
                  .slice(0, 8)
                  .map((term) => (
                    <button
                      key={term}
                      type="button"
                      className="bk-search-page__recent-chip"
                      onClick={() => submit(term)}
                    >
                      {term}
                    </button>
                  ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {initial && isLiveTyping && querySuggestions.length > 0 ? (
        <ul className="bk-search-page__inline-suggest" aria-label="Search suggestions">
          {querySuggestions.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                className="bk-search-page__inline-item"
                onClick={() => submit(s.text)}
              >
                {s.image ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img className="bk-search-page__inline-thumb" src={s.image} alt="" />
                ) : (
                  <span className="bk-search-page__inline-thumb" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.3-4.3" />
                    </svg>
                  </span>
                )}
                <span className="bk-search-page__inline-text">
                  {renderSuggestionText(s.text, correctedQuery || initial)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {initial && visibleProducts.length > 0 ? (
        <div className="bk-search-page__results-head">
          Showing results for &quot;{correctedQuery || initial}&quot;
        </div>
      ) : null}

      {loading ? <p className="bk-plp__loading">{t('search.searching')}</p> : null}

      {!loading && initial && visibleProducts.length === 0 ? (
        <p className="bk-plp__empty">No results for “{initial}”</p>
      ) : null}

      <div className="bk-plp__grid bk-search-page__grid">
        {visibleProducts.map((p) => (
          <Card key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="bk-search-page">
          <p className="bk-plp__loading">Loading…</p>
        </div>
      }
    >
      <SearchInner />
    </Suspense>
  );
}
