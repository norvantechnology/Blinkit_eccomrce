'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  ImageUrlOrUploadField,
  StatusPill,
  apiErrorMessage,
} from '@/components/catalog/CatalogUi';
import {
  bannersService,
  type AdminBanner,
  type BannerInput,
  type BannerPlacement,
} from '@/services/promotions.service';

const PLACEMENTS: Array<{ value: BannerPlacement; label: string }> = [
  { value: 'home_hero', label: 'Home Hero Banner' },
  { value: 'home_promo', label: 'Home Promo Strip' },
  { value: 'category', label: 'Category Page' },
  { value: 'search', label: 'Search Spotlight' },
];

const EMPTY: BannerInput = {
  title: '',
  subtitle: '',
  imageUrl: '',
  linkUrl: '',
  placement: 'home_promo',
  sortOrder: 0,
  isActive: true,
};

export default function BannersPage() {
  const [rows, setRows] = useState<AdminBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [placementFilter, setPlacementFilter] = useState<'all' | BannerPlacement>('all');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<BannerInput>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    bannersService
      .list()
      .then(setRows)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load banners')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () =>
      placementFilter === 'all'
        ? rows
        : rows.filter((b) => b.placement === placementFilter),
    [rows, placementFilter],
  );

  const flash = (text: string) => {
    setError('');
    setMessage(text);
    window.setTimeout(() => setMessage(''), 2500);
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY, sortOrder: rows.length + 1 });
    setShowForm(true);
  };

  const openEdit = (b: AdminBanner) => {
    setEditingId(b.id);
    setForm({
      title: b.title,
      subtitle: b.subtitle || '',
      imageUrl: b.imageUrl,
      linkUrl: b.linkUrl || '',
      placement: b.placement,
      sortOrder: b.sortOrder,
      isActive: b.isActive,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.imageUrl.trim()) {
      setError('Title and Image URL are required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload: BannerInput = {
        title: form.title.trim(),
        subtitle: form.subtitle?.trim() || null,
        imageUrl: form.imageUrl.trim(),
        linkUrl: form.linkUrl?.trim() || null,
        placement: form.placement,
        sortOrder: Number(form.sortOrder) || 0,
        isActive: form.isActive ?? true,
      };
      if (editingId) {
        await bannersService.update(editingId, payload);
        flash('Banner updated');
      } else {
        await bannersService.create(payload);
        flash('Banner created');
      }
      setShowForm(false);
      load();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save banner'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (b: AdminBanner) => {
    setBusyId(b.id);
    setError('');
    try {
      await bannersService.update(b.id, { isActive: !b.isActive });
      setRows((prev) => prev.map((r) => (r.id === b.id ? { ...r, isActive: !b.isActive } : r)));
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not toggle banner'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (b: AdminBanner) => {
    if (!window.confirm(`Delete banner "${b.title}"?`)) return;
    setBusyId(b.id);
    setError('');
    try {
      await bannersService.remove(b.id);
      setRows((prev) => prev.filter((r) => r.id !== b.id));
      flash('Banner deleted');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete banner'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PermissionGate
      permission="banners.manage"
      fallback={<PageHeader title="Banners" description="You need banners.manage permission." />}
    >
      <div className="w-full space-y-5">
        <PageHeader
          title="Storefront Banners"
          description="Control homepage hero banners, promo tiles, and category spotlight creative."
        >
          <Button type="button" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            Add Banner
          </Button>
        </PageHeader>

        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}
        {message ? (
          <div className="rounded-xl border border-[#b7ceb9] bg-[#e4f5e8] px-4 py-3 text-sm font-medium text-[#0c831f]">
            {message}
          </div>
        ) : null}

        {showForm ? (
          <Card padding="md">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--divider)] pb-3">
              <h2 className="text-base font-semibold text-[var(--foreground)]">
                {editingId ? 'Edit Banner' : 'New Banner'}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-soft)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSubmit(e)} className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input
                label="Banner Title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Paan Corner / Pharmacy"
                required
              />
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[var(--foreground)]">
                  Placement
                </label>
                <select
                  value={form.placement}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, placement: e.target.value as BannerPlacement }))
                  }
                  className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm outline-none focus:border-[var(--primary)]"
                >
                  {PLACEMENTS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label="Subtitle (optional)"
                value={form.subtitle || ''}
                onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
              />
              <Input
                label="Target Redirect URL / Path"
                value={form.linkUrl || ''}
                onChange={(e) => setForm((f) => ({ ...f, linkUrl: e.target.value }))}
                placeholder="/c/fruits-vegetables"
              />
              <div className="md:col-span-2">
                <ImageUrlOrUploadField
                  label="Banner Image URL"
                  value={form.imageUrl}
                  onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
                  folder="banners"
                />
              </div>
              <Input
                label="Sort Order"
                type="number"
                min={0}
                value={String(form.sortOrder ?? 0)}
                onChange={(e) => setForm((f) => ({ ...f, sortOrder: Number(e.target.value) || 0 }))}
              />
              <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium text-[var(--foreground)]">
                <input
                  type="checkbox"
                  checked={form.isActive ?? true}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                  className="h-4 w-4 accent-[#0c831f]"
                />
                Active banner
              </label>
              <div className="flex justify-end gap-2 md:col-span-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={saving}>
                  {editingId ? 'Save Changes' : 'Create Banner'}
                </Button>
              </div>
            </form>
          </Card>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPlacementFilter('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              placementFilter === 'all'
                ? 'bg-[#0c831f] text-white'
                : 'border border-[var(--border)] bg-white text-[var(--muted-foreground)]'
            }`}
          >
            All ({rows.length})
          </button>
          {PLACEMENTS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setPlacementFilter(p.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                placementFilter === p.value
                  ? 'bg-[#0c831f] text-white'
                  : 'border border-[var(--border)] bg-white text-[var(--muted-foreground)]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {loading ? (
          <Card>
            <p className="py-8 text-center text-sm text-[var(--muted)]">Loading banners...</p>
          </Card>
        ) : filtered.length === 0 ? (
          <Card>
            <p className="py-8 text-center text-sm text-[var(--muted)]">No banners found.</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((b) => (
              <Card key={b.id} padding="none" className="overflow-hidden">
                <div className="h-40 w-full bg-[var(--surface-soft)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.imageUrl} alt={b.title} className="h-full w-full object-cover" />
                </div>
                <div className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-[var(--foreground)]">{b.title}</h3>
                      {b.subtitle ? (
                        <p className="text-xs text-[var(--muted)]">{b.subtitle}</p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      disabled={busyId === b.id}
                      onClick={() => void toggleActive(b)}
                    >
                      <StatusPill tone={b.isActive ? 'green' : 'neutral'}>
                        {b.isActive ? 'Active' : 'Inactive'}
                      </StatusPill>
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
                    <span>
                      {PLACEMENTS.find((p) => p.value === b.placement)?.label || b.placement} · #
                      {b.sortOrder}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(b)}
                        className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--surface-soft)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => void handleDelete(b)}
                        className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PermissionGate>
  );
}
