'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import apiClient from '@/lib/api-client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { apiErrorMessage } from '@/components/catalog/CatalogUi';

export interface AdminCategoryGuide {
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
}

export function CategoryGuideModal({
  categoryId,
  categoryName,
  onClose,
}: {
  categoryId: string;
  categoryName: string;
  onClose: () => void;
}) {
  const [guide, setGuide] = useState<AdminCategoryGuide | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    apiClient
      .get(`/admin/categories/${categoryId}/guide`)
      .then((res) => setGuide(res.data.data.guide as AdminCategoryGuide))
      .catch((err) => setError(apiErrorMessage(err, 'Could not load category guide')))
      .finally(() => setLoading(false));
  }, [categoryId]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!guide) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await apiClient.put(`/admin/categories/${categoryId}/guide`, guide);
      setMessage('Category guide & FAQs saved! Live on storefront.');
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to save category guide'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
          <div>
            <h2 className="text-lg font-bold">Edit Blinkit Guide &amp; FAQs — {categoryName}</h2>
            <p className="text-xs text-[var(--muted)]">
              Customize Types, Uses, Benefits, FAQs, and SEO text shown at the bottom of this category page.
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        {message ? <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{message}</div> : null}
        {error ? <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div> : null}

        {loading || !guide ? (
          <p className="py-8 text-center text-sm text-[var(--muted)]">Loading guide editor…</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-5">
            <Input
              label="Page Heading"
              value={guide.title}
              onChange={(e) => setGuide({ ...guide, title: e.target.value })}
              required
            />

            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--foreground)]">Intro Paragraphs</label>
              <textarea
                rows={4}
                value={guide.intro}
                onChange={(e) => setGuide({ ...guide, intro: e.target.value })}
                className="w-full rounded-lg border border-[var(--border)] p-2.5 text-sm"
              />
            </div>

            <div className="space-y-2 rounded-xl border border-[var(--border)] p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Types ({guide.types.length})</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setGuide({ ...guide, types: [...guide.types, { heading: '', description: '' }] })
                  }
                >
                  <Plus className="mr-1 h-3.5 w-3.5" /> Add Type
                </Button>
              </div>
              {guide.types.map((t, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_2fr_auto]">
                  <input
                    value={t.heading}
                    onChange={(e) => {
                      const next = [...guide.types];
                      next[idx] = { ...next[idx], heading: e.target.value };
                      setGuide({ ...guide, types: next });
                    }}
                    placeholder="Type heading"
                    className="h-9 rounded-lg border border-[var(--border)] px-2.5 text-xs"
                  />
                  <input
                    value={t.description}
                    onChange={(e) => {
                      const next = [...guide.types];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setGuide({ ...guide, types: next });
                    }}
                    placeholder="Type description"
                    className="h-9 rounded-lg border border-[var(--border)] px-2.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setGuide({ ...guide, types: guide.types.filter((_, i) => i !== idx) })}
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-2 rounded-xl border border-[var(--border)] p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Frequently Asked Questions ({guide.faqs.length})</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setGuide({ ...guide, faqs: [...guide.faqs, { q: `${guide.faqs.length + 1}. `, a: '' }] })
                  }
                >
                  <Plus className="mr-1 h-3.5 w-3.5" /> Add FAQ
                </Button>
              </div>
              {guide.faqs.map((faq, idx) => (
                <div key={idx} className="space-y-1.5 rounded-lg bg-slate-50 p-2.5">
                  <div className="flex gap-2">
                    <input
                      value={faq.q}
                      onChange={(e) => {
                        const next = [...guide.faqs];
                        next[idx] = { ...next[idx], q: e.target.value };
                        setGuide({ ...guide, faqs: next });
                      }}
                      placeholder="Question"
                      className="h-8 flex-1 rounded border border-[var(--border)] bg-white px-2.5 text-xs font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => setGuide({ ...guide, faqs: guide.faqs.filter((_, i) => i !== idx) })}
                      className="rounded p-1 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <input
                    value={faq.a}
                    onChange={(e) => {
                      const next = [...guide.faqs];
                      next[idx] = { ...next[idx], a: e.target.value };
                      setGuide({ ...guide, faqs: next });
                    }}
                    placeholder="Answer"
                    className="h-8 w-full rounded border border-[var(--border)] bg-white px-2.5 text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Bottom SEO Heading"
                value={guide.seoTitle}
                onChange={(e) => setGuide({ ...guide, seoTitle: e.target.value })}
              />
              <Input
                label="Price List Heading"
                value={guide.priceListTitle}
                onChange={(e) => setGuide({ ...guide, priceListTitle: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--foreground)]">Bottom Cities &amp; Brands Text</label>
              <textarea
                rows={3}
                value={guide.seoBody}
                onChange={(e) => setGuide({ ...guide, seoBody: e.target.value })}
                className="w-full rounded-lg border border-[var(--border)] p-2.5 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-3">
              <Button type="button" variant="outline" onClick={onClose}>Close</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Guide & FAQs'}</Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

