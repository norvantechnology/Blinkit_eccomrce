'use client';

import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Package } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { uploadFileDirect, type UploadFolder } from '@/services/uploads.service';
import { cn } from '@/lib/utils';

export function apiErrorMessage(err: unknown, fallback: string): string {
  const e = err as {
    response?: { data?: { message?: string; errors?: Array<{ message: string }> } };
  };
  return (
    e?.response?.data?.errors?.[0]?.message ||
    e?.response?.data?.message ||
    (err instanceof Error ? err.message : fallback)
  );
}

export function slugifyText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function StatusPill({
  tone,
  children,
}: {
  tone: 'green' | 'amber' | 'red' | 'neutral';
  children: React.ReactNode;
}) {
  const styles =
    tone === 'green'
      ? 'bg-[#e4f5e8] text-[#0c831f] border-[#b7ceb9]'
      : tone === 'amber'
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : tone === 'red'
          ? 'bg-red-50 text-red-700 border-red-200'
          : 'bg-[var(--surface-soft)] text-[var(--muted-foreground)] border-[var(--border)]';
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        styles,
      )}
    >
      {children}
    </span>
  );
}

export function CatalogThumb({
  src,
  alt,
  size = 'md',
}: {
  src?: string | null;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const box =
    size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-14 w-14' : 'h-11 w-11';
  if (!src) {
    return (
      <div
        className={cn(
          box,
          'flex shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted)]',
        )}
      >
        <Package className="h-4 w-4" />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={cn(
        box,
        'shrink-0 rounded-xl border border-[var(--border)] bg-white object-contain p-1',
      )}
    />
  );
}

export function ImageUrlOrUploadField({
  label,
  value,
  onChange,
  folder = 'products',
  placeholder = 'https://cdn.example.com/image.png',
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder?: UploadFolder;
  placeholder?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');

  const handleFile = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setErr('');
    try {
      const uploaded = await uploadFileDirect(file, folder);
      onChange(uploaded.url);
    } catch (e) {
      setErr(apiErrorMessage(e, 'Upload failed (enter https:// URL directly in local mode)'));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Input
            label={label}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
          />
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => void handleFile(e.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-white px-3 text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--surface-soft)] disabled:opacity-50"
          title="Upload image to S3"
        >
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ImagePlus className="h-4 w-4 text-[var(--primary)]" />
          )}
          Upload
        </button>
      </div>
      {err ? <p className="text-xs text-red-600">{err}</p> : null}
    </div>
  );
}

export interface CategoryOption {
  id: string;
  slug: string;
  name: string;
  label: string;
  isChild: boolean;
}

export function flattenCategoryOptions(
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    parentId?: string | null;
    children?: Array<{ id: string; name: string; slug: string }>;
  }>,
): CategoryOption[] {
  const seen = new Set<string>();
  const out: CategoryOption[] = [];
  const roots = categories.filter((c) => !c.parentId);
  const childrenByParent = new Map<string, Array<{ id: string; name: string; slug: string }>>();

  for (const c of categories) {
    if (c.parentId) {
      const arr = childrenByParent.get(c.parentId) || [];
      arr.push({ id: c.id, name: c.name, slug: c.slug });
      childrenByParent.set(c.parentId, arr);
    }
  }

  for (const root of roots) {
    if (!seen.has(root.id)) {
      seen.add(root.id);
      out.push({ id: root.id, slug: root.slug, name: root.name, label: root.name, isChild: false });
    }
    const kids = root.children?.length ? root.children : childrenByParent.get(root.id) || [];
    for (const k of kids) {
      if (!seen.has(k.id)) {
        seen.add(k.id);
        out.push({
          id: k.id,
          slug: k.slug,
          name: k.name,
          label: `↳ ${k.name}`,
          isChild: true,
        });
      }
    }
  }

  for (const c of categories) {
    if (!seen.has(c.id)) {
      seen.add(c.id);
      out.push({ id: c.id, slug: c.slug, name: c.name, label: c.name, isChild: Boolean(c.parentId) });
    }
  }
  return out;
}
