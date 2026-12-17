'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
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

const EMPTY_FORM: CategoryInput = {
  name: '',
  slug: '',
  imageUrl: '',
  parentId: null,
  sortOrder: 0,
  isActive: true,
};

export default function CategoriesPage() {
  const [rows, setRows] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CategoryInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [guideTarget, setGuideTarget] = useState<{ id: string; name: string } | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    categoriesService
      .list()
      .then(setRows)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load categories')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const flash = (text: string) => {
    setError('');
    setMessage(text);
    window.setTimeout(() => setMessage(''), 2500);
  };

  const parentMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of rows) m.set(c.id, c.name);
    return m;
  }, [rows]);

  const topLevelOptions = useMemo(
    () => rows.filter((c) => !c.parentId && c.id !== editingId),
    [rows, editingId],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((c) => {
      if (c.parentId) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.slug.toLowerCase().includes(q)) {
        return false;
      }
      if (statusFilter === 'active' && !c.isActive) return false;
      if (statusFilter === 'inactive' && c.isActive) return false;
      return true;
    });
  }, [rows, search, statusFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, sortOrder: rows.length + 1 });
    setShowForm(true);
  };

  const openEdit = (cat: AdminCategory) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name,
      slug: cat.slug,
      imageUrl: cat.imageUrl || '',
      parentId: cat.parentId,
      sortOrder: cat.sortOrder,
      isActive: cat.isActive,
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Category name is required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload: CategoryInput = {
        name: form.name.trim(),
        slug: form.slug?.trim() || slugifyText(form.name),
        imageUrl: form.imageUrl?.trim() ? form.imageUrl.trim() : null,
        parentId: form.parentId || null,
        sortOrder: Number(form.sortOrder) || 0,
        isActive: form.isActive ?? true,
      };
      if (editingId) {
        await categoriesService.update(editingId, payload);
        flash('Category updated');
      } else {
        await categoriesService.create(payload);
        flash('Category created');
      }
      closeForm();
      load();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save category'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (cat: AdminCategory) => {
    setBusyId(cat.id);
    setError('');
    try {
      await categoriesService.update(cat.id, { isActive: !cat.isActive });
      setRows((prev) => prev.map((r) => (r.id === cat.id ? { ...r, isActive: !cat.isActive } : r)));
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not toggle status'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (cat: AdminCategory) => {
    if (!window.confirm(`Delete category "${cat.name}" and all of its sub-categories?`)) {
      return;
    }
    setBusyId(cat.id);
    setError('');
    try {
      await categoriesService.remove(cat.id);
      setRows((prev) => prev.filter((r) => r.id !== cat.id));
      flash('Category deleted');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete category'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PermissionGate
      permission="categories.manage"
      fallback={<PageHeader title="Categories" description="You need categories.manage permission." />}
    >
      <div className="w-full space-y-5">
        <PageHeader
          title="Categories"
          description="Manage storefront aisles, category tiles, hierarchy, and display order."
        >
          <Link
            href="/catalog/sub-categories"
            className="inline-flex h-10 items-center rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-white px-4 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--surface-soft)]"
          >
            View Sub-Categories
          </Link>
          <Button
            type="button"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={openCreate}
          >
            Add Category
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
                {editingId ? 'Edit Category' : 'New Category'}
              </h2>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-soft)]"
                aria-label="Close form"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSubmit(e)} className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input
                label="Category Name"
                value={form.name}
                onChange={(e) => {
                  const nextName = e.target.value;
                  setForm((f) => ({
                    ...f,
                    name: nextName,
                    slug: editingId ? f.slug : slugifyText(nextName),
                  }));
                }}
                placeholder="Dairy, Bread & Eggs"
                required
              />
              <Input
                label="URL Slug"
                value={form.slug || ''}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                placeholder="dairy-bread-eggs"
              />
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[var(--foreground)]">
                  Parent Category
                </label>
                <select
                  value={form.parentId || ''}
                  onChange={(e) => setForm((f) => ({ ...f, parentId: e.target.value || null }))}
                  className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)]"
                >
                  <option value="">None (Top-Level Category)</option>
                  {topLevelOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label="Sort Order"
                type="number"
                min={0}
                value={String(form.sortOrder ?? 0)}
                onChange={(e) => setForm((f) => ({ ...f, sortOrder: Number(e.target.value) || 0 }))}
              />
              <div className="md:col-span-2">
                <ImageUrlOrUploadField
                  label="Category Tile Image URL"
                  value={form.imageUrl || ''}
                  onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
                  folder="misc"
                  placeholder="https://cdn.grofers.com/..."
                />
              </div>
              <label className="flex items-center gap-2 text-sm font-medium text-[var(--foreground)]">
                <input
                  type="checkbox"
                  checked={form.isActive ?? true}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                  className="h-4 w-4 accent-[#0c831f]"
                />
                Visible on storefront
              </label>
              <div className="flex justify-end gap-2 md:col-span-2">
                <Button type="button" variant="outline" onClick={closeForm}>
                  Cancel
                </Button>
                <Button type="submit" loading={saving}>
                  {editingId ? 'Save Changes' : 'Create Category'}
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
                placeholder="Search categories or slug..."
                className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-soft)] pl-9 pr-3 text-sm outline-none focus:border-[var(--primary)] focus:bg-white"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
                className="h-10 rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-[var(--divider)] bg-[var(--surface-soft)] text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Parent</th>
                  <th className="px-4 py-3">Sub-Categories</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--divider)]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[var(--muted)]">
                      Loading categories...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[var(--muted)]">
                      No categories match your filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((cat) => (
                    <tr key={cat.id} className="hover:bg-[var(--surface-soft)]/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <CatalogThumb src={cat.imageUrl} alt={cat.name} />
                          <span className="font-semibold text-[var(--foreground)]">{cat.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--muted)]">{cat.slug}</td>
                      <td className="px-4 py-3 text-[var(--muted-foreground)]">
                        {cat.parentId ? parentMap.get(cat.parentId) || 'Parent' : <StatusPill tone="neutral">Top-level</StatusPill>}
                      </td>
                      <td className="px-4 py-3 text-[var(--muted-foreground)]">
                        {cat.children?.length ?? 0}
                      </td>
                      <td className="px-4 py-3 font-medium">{cat.sortOrder}</td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={busyId === cat.id}
                          onClick={() => void toggleActive(cat)}
                          title="Click to toggle status"
                        >
                          <StatusPill tone={cat.isActive ? 'green' : 'neutral'}>
                            {cat.isActive ? 'Active' : 'Inactive'}
                          </StatusPill>
                        </button>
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
                            aria-label={`Edit ${cat.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busyId === cat.id}
                            onClick={() => void handleDelete(cat)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"
                            aria-label={`Delete ${cat.name}`}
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
