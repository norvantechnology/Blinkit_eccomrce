'use client';

import { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { apiErrorMessage } from '@/components/catalog/CatalogUi';
import apiClient from '@/lib/api-client';

interface UsefulLinkRow {
  slug: string;
  label: string;
  column: number;
  isActive: boolean;
  title: string;
  subtitle: string;
  body: string;
}

export default function UsefulLinksSettingsPage() {
  const [links, setLinks] = useState<UsefulLinkRow[]>([]);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    apiClient
      .get('/admin/useful-links')
      .then((res) => {
        const list = (res.data?.data?.links || []) as UsefulLinkRow[];
        setLinks(list);
        if (list[0]) setSelectedSlug(list[0].slug);
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load useful links')))
      .finally(() => setLoading(false));
  }, []);

  const selectedIdx = links.findIndex((l) => l.slug === selectedSlug);
  const current = selectedIdx >= 0 ? links[selectedIdx] : null;

  const updateCurrent = (patch: Partial<UsefulLinkRow>) => {
    if (selectedIdx < 0) return;
    setLinks((prev) => {
      const next = [...prev];
      next[selectedIdx] = { ...next[selectedIdx], ...patch };
      return next;
    });
    if (patch.slug !== undefined) setSelectedSlug(patch.slug);
  };

  const addNew = () => {
    const slug = `page-${Date.now().toString(36)}`;
    const row: UsefulLinkRow = {
      slug,
      label: 'New Page',
      column: 3,
      isActive: true,
      title: 'New Info Page',
      subtitle: 'Add a concise subtitle here.',
      body: 'Write page details here.',
    };
    setLinks((prev) => [...prev, row]);
    setSelectedSlug(slug);
  };

  const removeCurrent = () => {
    if (selectedIdx < 0) return;
    const next = links.filter((_, idx) => idx !== selectedIdx);
    setLinks(next);
    setSelectedSlug(next[0]?.slug || '');
  };

  const handleSaveAll = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const res = await apiClient.put('/admin/useful-links', { links });
      const saved = (res.data?.data?.links || links) as UsefulLinkRow[];
      setLinks(saved);
      setMessage('All Useful Links & Info Pages saved! Live on storefront footer.');
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to save useful links'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <PermissionGate permission="store.manage" fallback={<PageHeader title="Useful Links & Pages" description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader
          title="Useful Links & Footer Pages"
          description="Manage all 17 footer Useful Links (Blog, Privacy, Terms, FAQs, Partner, Franchise, Recipes, etc.) and their full storefront pages."
        >
          <Button type="button" variant="outline" size="sm" onClick={addNew}>
            <Plus className="mr-1.5 h-4 w-4" /> Add Link
          </Button>
          <Button type="button" size="sm" onClick={() => void handleSaveAll()} disabled={saving || loading}>
            <Save className="mr-1.5 h-4 w-4" /> {saving ? 'Saving…' : 'Save All Changes'}
          </Button>
        </PageHeader>

        {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{message}</div> : null}
        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</div> : null}

        {loading ? (
          <Card padding="lg"><p className="text-sm text-[var(--muted)]">Loading useful links…</p></Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <Card padding="md" className="space-y-1.5 max-h-[600px] overflow-y-auto">
              <p className="text-xs font-semibold uppercase text-[var(--muted)] pb-1">
                Footer Links ({links.length})
              </p>
              {links.map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => setSelectedSlug(item.slug)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs ${
                    selectedSlug === item.slug
                      ? 'border-[#0c831f] bg-emerald-50 font-semibold text-[#0c831f]'
                      : 'border-[var(--border)] hover:bg-slate-50'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="text-[11px] text-[var(--muted)]">
                    Col {item.column} {!item.isActive ? '· Hidden' : ''}
                  </span>
                </button>
              ))}
            </Card>

            <Card padding="lg" className="space-y-4 lg:col-span-2">
              {current ? (
                <>
                  <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                    <h3 className="text-base font-semibold">Edit: {current.label}</h3>
                    <Button type="button" size="sm" variant="outline" onClick={removeCurrent}>
                      <Trash2 className="mr-1 h-3.5 w-3.5 text-red-600" /> Remove
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Input
                      label="Footer Label *"
                      value={current.label}
                      onChange={(e) => updateCurrent({ label: e.target.value })}
                    />
                    <Input
                      label="URL Slug (/info/...) *"
                      value={current.slug}
                      onChange={(e) => updateCurrent({ slug: e.target.value })}
                    />
                    <div className="space-y-1">
                      <label className="block text-xs font-medium">Footer Column</label>
                      <select
                        value={current.column}
                        onChange={(e) => updateCurrent({ column: Number(e.target.value) })}
                        className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm"
                      >
                        <option value={1}>Column 1</option>
                        <option value={2}>Column 2</option>
                        <option value={3}>Column 3</option>
                      </select>
                    </div>
                  </div>

                  <Input
                    label="Page Title *"
                    value={current.title}
                    onChange={(e) => updateCurrent({ title: e.target.value })}
                  />
                  <Input
                    label="Subtitle"
                    value={current.subtitle}
                    onChange={(e) => updateCurrent({ subtitle: e.target.value })}
                  />
                  <div className="space-y-1">
                    <label className="block text-xs font-medium">Page Body (paragraphs)</label>
                    <textarea
                      rows={6}
                      value={current.body}
                      onChange={(e) => updateCurrent({ body: e.target.value })}
                      className="w-full rounded-lg border border-[var(--border)] p-3 text-sm"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={current.isActive}
                      onChange={(e) => updateCurrent({ isActive: e.target.checked })}
                    />
                    Visible in Storefront Footer
                  </label>
                </>
              ) : (
                <p className="text-sm text-[var(--muted)]">Select a link from the left to edit.</p>
              )}
            </Card>
          </div>
        )}
      </div>
    </PermissionGate>
  );
}

