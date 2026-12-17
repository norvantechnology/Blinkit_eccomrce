'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import PermissionGate from '@/components/guards/PermissionGate';
import { CategoryGuideModal } from '@/components/catalog/CategoryGuideModal';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  CatalogThumb,
  ImageUrlOrUploadField,
  StatusPill,
  apiErrorMessage,
  slugifyText,
} from '@/components/catalog/CatalogUi';
import {
  categoriesService,
  type AdminCategory,
  type CategoryInput,
} from '@/services/products.service';

export default function SubCategoriesPage() {
  const [allCategories, setAllCategories] = useState<AdminCategory[]>([]);
  const [parentId, setParentId] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formParentId, setFormParentId] = useState('');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [guideTarget, setGuideTarget] = useState<{ id: string; name: string } | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    categoriesService
      .list()
      .then(setAllCategories)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load sub-categories')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const parents = useMemo(
    () => allCategories.filter((c) => !c.parentId),
    [allCategories],
  );

  const parentMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of parents) m.set(c.id, c.name);
    return m;
  }, [parents]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allCategories.filter((c) => {
      if (!c.parentId) return false;
      if (parentId !== 'ALL' && c.parentId !== parentId) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.slug.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allCategories, parentId, search]);

  const flash = (text: string) => {
    setError('');
    setMessage(text);
    window.setTimeout(() => setMessage(''), 2500);
  };

  const openCreate = () => {
    setEditingId(null);
    setFormParentId(parentId !== 'ALL' ? parentId : parents[0]?.id || '');
    setName('');
    setSlug('');
    setImageUrl('');
    setSortOrder(rows.length + 1);
    setIsActive(true);
    setShowForm(true);
  };

  const openEdit = (cat: AdminCategory) => {
    setEditingId(cat.id);
    setFormParentId(cat.parentId || parents[0]?.id || '');
    setName(cat.name);
    setSlug(cat.slug);
    setImageUrl(cat.imageUrl || '');
    setSortOrder(cat.sortOrder);
    setIsActive(cat.isActive);
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formParentId) {
      setError('Select a parent category');
      return;
    }
    if (!name.trim()) {
      setError('Sub-category name is required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload: CategoryInput = {
        name: name.trim(),
        slug: slug.trim() || slugifyText(name),
        imageUrl: imageUrl.trim() || null,
        parentId: formParentId,
        sortOrder: Number(sortOrder) || 0,
        isActive,
      };
      if (editingId) {
        await categoriesService.update(editingId, payload);
        flash('Sub-category updated');
      } else {
        await categoriesService.createSubcategory(formParentId, payload);
        flash('Sub-category created');
      }
      setShowForm(false);
      load();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save sub-category'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: AdminCategory) => {
    if (!window.confirm(`Delete sub-category "${cat.name}"?`)) return;
    setBusyId(cat.id);
    setError('');
    try {
      await categoriesService.remove(cat.id);
      setAllCategories((prev) => prev.filter((r) => r.id !== cat.id));
      flash('Sub-category deleted');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete sub-category'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PermissionGate
      permission="categories.manage"
      fallback={<PageHeader title="Sub-Categories" description="You need categories.manage permission." />}
    >
      <div className="w-full space-y-5">
        <PageHeader
          title="Sub-Categories"
          description="Left-rail sub-aisles grouped under top-level storefront categories."
        >
          <Button type="button" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            Add Sub-Category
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
                {editingId ? 'Edit Sub-Category' : 'New Sub-Category'}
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
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[var(--foreground)]">
                  Parent Category
                </label>
                <select
                  value={formParentId}
                  onChange={(e) => setFormParentId(e.target.value)}
                  required
                  className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)]"
                >
                  <option value="">Select parent...</option>
                  {parents.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label="Sort Order"
                type="number"
                min={0}
                value={String(sortOrder)}
                onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
              />
              <Input
                label="Sub-Category Name"
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (!editingId) setSlug(slugifyText(val));
                }}
                placeholder="Milk & Yogurt"
                required
              />
              <Input
                label="Slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="milk-yogurt"
              />
              <div className="md:col-span-2">
                <ImageUrlOrUploadField
                  label="Sub-Category Image URL"
                  value={imageUrl}
                  onChange={setImageUrl}
                  folder="misc"
                />
              </div>
              <label className="flex items-center gap-2 text-sm font-medium text-[var(--foreground)]">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-[#0c831f]"
                />
                Visible on storefront
              </label>
              <div className="flex justify-end gap-2 md:col-span-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={saving}>
                  {editingId ? 'Save Changes' : 'Create Sub-Category'}
                </Button>
              </div>
            </form>
          </Card>
        ) : null}

        <Card padding="none" className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--divider)] p-4">
            <div className="relative min-w-[220px] flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search sub-categories..."
                className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-soft)] pl-9 pr-3 text-sm outline-none focus:border-[var(--primary)] focus:bg-white"
              />
            </div>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="h-10 rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none"
            >
              <option value="ALL">All Parent Categories ({parents.length})</option>
              {parents.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-[var(--divider)] bg-[var(--surface-soft)] text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Sub-Category</th>
                  <th className="px-4 py-3">Parent Category</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--divider)]">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[var(--muted)]">
                      Loading sub-categories...
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[var(--muted)]">
                      No sub-categories found.
                    </td>
                  </tr>
                ) : (
                  rows.map((cat) => (
                    <tr key={cat.id} className="hover:bg-[var(--surface-soft)]/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <CatalogThumb src={cat.imageUrl} alt={cat.name} />
                          <span className="font-semibold text-[var(--foreground)]">{cat.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[var(--muted-foreground)]">
                        {cat.parentId ? parentMap.get(cat.parentId) || '—' : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--muted)]">{cat.slug}</td>
                      <td className="px-4 py-3">{cat.sortOrder}</td>
                      <td className="px-4 py-3">
                        <StatusPill tone={cat.isActive ? 'green' : 'neutral'}>
                          {cat.isActive ? 'Active' : 'Inactive'}
                        </StatusPill>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setGuideTarget({ id: cat.id, name: cat.name })}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2 py-1 text-xs font-medium text-[#0c831f] hover:bg-emerald-50"
                            title="Edit Blinkit Guide & FAQs"
                          >
                            <BookOpen className="h-3.5 w-3.5" /> Guide
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(cat)}
                            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted-foreground)] hover:bg-white"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busyId === cat.id}
                            onClick={() => void handleDelete(cat)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
      {guideTarget ? (
        <CategoryGuideModal
          categoryId={guideTarget.id}
          categoryName={guideTarget.name}
          onClose={() => setGuideTarget(null)}
        />
      ) : null}
    </PermissionGate>
  );
}
