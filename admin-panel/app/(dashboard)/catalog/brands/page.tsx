'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  CatalogThumb,
  ImageUrlOrUploadField,
  StatusPill,
  apiErrorMessage,
} from '@/components/catalog/CatalogUi';
import { brandsService, type AdminBrand } from '@/services/products.service';

export default function BrandsPage() {
  const [rows, setRows] = useState<AdminBrand[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    brandsService
      .list()
      .then(setRows)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load brands')))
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? rows.filter((b) => b.name.toLowerCase().includes(q)) : rows;
  }, [rows, search]);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setLogoUrl('');
    setIsActive(true);
    setShowForm(true);
  };

  const openEdit = (brand: AdminBrand) => {
    setEditingId(brand.id);
    setName(brand.name);
    setLogoUrl(brand.logoUrl || '');
    setIsActive(brand.isActive);
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Brand name is required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: name.trim(),
        logoUrl: logoUrl.trim() || null,
        isActive,
      };
      if (editingId) {
        await brandsService.update(editingId, payload);
        flash('Brand updated');
      } else {
        await brandsService.create(payload);
        flash('Brand created');
      }
      setShowForm(false);
      load();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save brand'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (brand: AdminBrand) => {
    setBusyId(brand.id);
    setError('');
    try {
      await brandsService.update(brand.id, { isActive: !brand.isActive });
      setRows((prev) => prev.map((b) => (b.id === brand.id ? { ...b, isActive: !b.isActive } : b)));
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not update brand'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (brand: AdminBrand) => {
    if (!window.confirm(`Delete brand "${brand.name}"?`)) return;
    setBusyId(brand.id);
    setError('');
    try {
      await brandsService.remove(brand.id);
      setRows((prev) => prev.filter((b) => b.id !== brand.id));
      flash('Brand deleted');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete brand'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PermissionGate
      permission="brands.manage"
      fallback={<PageHeader title="Brands" description="You need brands.manage permission." />}
    >
      <div className="w-full space-y-5">
        <PageHeader
          title="Brands"
          description="Manage product brands, partner logos, and storefront visibility."
        >
          <Button type="button" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            Add Brand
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
                {editingId ? 'Edit Brand' : 'New Brand'}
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
                label="Brand Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Amul"
                required
              />
              <ImageUrlOrUploadField
                label="Brand Logo URL"
                value={logoUrl}
                onChange={setLogoUrl}
                folder="misc"
              />
              <label className="flex items-center gap-2 text-sm font-medium text-[var(--foreground)]">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-[#0c831f]"
                />
                Active brand
              </label>
              <div className="flex justify-end gap-2 md:col-span-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={saving}>
                  {editingId ? 'Save Changes' : 'Create Brand'}
                </Button>
              </div>
            </form>
          </Card>
        ) : null}

        <Card padding="none" className="overflow-hidden">
          <div className="border-b border-[var(--divider)] p-4">
            <div className="relative max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search brands..."
                className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-soft)] pl-9 pr-3 text-sm outline-none focus:border-[var(--primary)] focus:bg-white"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead className="border-b border-[var(--divider)] bg-[var(--surface-soft)] text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Brand</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--divider)]">
                {loading ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-[var(--muted)]">
                      Loading brands...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-[var(--muted)]">
                      No brands found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((b) => (
                    <tr key={b.id} className="hover:bg-[var(--surface-soft)]/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <CatalogThumb src={b.logoUrl} alt={b.name} />
                          <span className="font-semibold text-[var(--foreground)]">{b.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={() => void toggleActive(b)}
                        >
                          <StatusPill tone={b.isActive ? 'green' : 'neutral'}>
                            {b.isActive ? 'Active' : 'Inactive'}
                          </StatusPill>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(b)}
                            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted-foreground)] hover:bg-white"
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
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </PermissionGate>
  );
}
