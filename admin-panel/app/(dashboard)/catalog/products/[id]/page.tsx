'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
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
  flattenCategoryOptions,
} from '@/components/catalog/CatalogUi';
import {
  brandsService,
  categoriesService,
  productsService,
  type AdminBrand,
  type AdminCategory,
  type AdminProduct,
  type AdminVariant,
} from '@/services/products.service';

type Tab = 'details' | 'variants' | 'images';

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const productId = params?.id || '';

  const [tab, setTab] = useState<Tab>('details');
  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [brands, setBrands] = useState<AdminBrand[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Details state
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [dietType, setDietType] = useState('veg');
  const [shelfPosition, setShelfPosition] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [description, setDescription] = useState('');
  const [nutritionalInfo, setNutritionalInfo] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [shelfLife, setShelfLife] = useState('');
  const [storageInstructions, setStorageInstructions] = useState('');
  const [manufacturerDetails, setManufacturerDetails] = useState('');
  const [countryOfOrigin, setCountryOfOrigin] = useState('India');
  const [returnPolicy, setReturnPolicy] = useState('');
  const [disclaimer, setDisclaimer] = useState('');
  const [savingDetails, setSavingDetails] = useState(false);

  // Add Variant state
  const [sku, setSku] = useState('');
  const [weightOrSize, setWeightOrSize] = useState('');
  const [mrp, setMrp] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [stock, setStock] = useState('25');
  const [addingVariant, setAddingVariant] = useState(false);

  // Add Image state
  const [cdnUrl, setCdnUrl] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [addingImage, setAddingImage] = useState(false);

  const hydrateProduct = useCallback((p: AdminProduct) => {
    setProduct(p);
    setName(p.name);
    setSlug(p.slug);
    setCategoryId(p.category?.id || '');
    setBrandId(p.brand?.id || '');
    setDietType(p.dietType || 'veg');
    setShelfPosition(p.shelfPosition != null ? String(p.shelfPosition) : '');
    setIsActive(p.isActive);
    setDescription(p.description || '');
    setNutritionalInfo(p.nutritionalInfo || '');
    setIngredients(p.ingredients || '');
    setShelfLife(p.shelfLife || '');
    setStorageInstructions(p.storageInstructions || '');
    setManufacturerDetails(p.manufacturerDetails || '');
    const attrs = p.attributes;
    if (attrs && !Array.isArray(attrs) && typeof attrs === 'object') {
      setCountryOfOrigin(attrs.countryOfOrigin || 'India');
      setReturnPolicy(attrs.returnPolicy || '');
      setDisclaimer(attrs.disclaimer || '');
    } else if (Array.isArray(attrs)) {
      const findAttr = (k: string) =>
        attrs.find((a) => (a.label || a.name || a.key || '').toLowerCase().includes(k))?.value || '';
      setCountryOfOrigin(findAttr('country') || 'India');
      setReturnPolicy(findAttr('return') || '');
      setDisclaimer(findAttr('disclaimer') || '');
    } else {
      setCountryOfOrigin('India');
      setReturnPolicy('');
      setDisclaimer('');
    }
  }, []);

  const loadAll = useCallback(() => {
    if (!productId) return;
    Promise.all([
      productsService.getById(productId),
      categoriesService.list(),
      brandsService.list(),
    ])
      .then(([p, cats, brs]) => {
        hydrateProduct(p);
        setCategories(cats);
        setBrands(brs);
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load product')))
      .finally(() => setLoading(false));
  }, [productId, hydrateProduct]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const flash = (text: string) => {
    setError('');
    setMessage(text);
    window.setTimeout(() => setMessage(''), 2500);
  };

  const saveDetails = async (e: FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setSavingDetails(true);
    setError('');
    try {
      const updated = await productsService.update(product.id, {
        name: name.trim(),
        slug: slug.trim(),
        categoryId,
        brandId: brandId || null,
        dietType: dietType || null,
        shelfPosition: shelfPosition.trim() === '' ? null : Number(shelfPosition),
        isActive,
        description: description || null,
        nutritionalInfo: nutritionalInfo || null,
        ingredients: ingredients || null,
        shelfLife: shelfLife || null,
        storageInstructions: storageInstructions || null,
        manufacturerDetails: manufacturerDetails || null,
        attributes: {
          ...(!Array.isArray(product.attributes) && product.attributes && typeof product.attributes === 'object'
            ? product.attributes
            : {}),
          countryOfOrigin: countryOfOrigin.trim() || 'India',
          returnPolicy: returnPolicy.trim(),
          disclaimer: disclaimer.trim(),
        },
      });
      hydrateProduct(updated);
      flash('Product details & compliance info saved');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not update product'));
    } finally {
      setSavingDetails(false);
    }
  };

  const addVariant = async (e: FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setAddingVariant(true);
    setError('');
    try {
      await productsService.createVariant(product.id, {
        sku: sku.trim().toUpperCase(),
        weightOrSize: weightOrSize.trim(),
        mrp: Number(mrp),
        sellingPrice: Number(sellingPrice),
        stock: Number(stock) || 0,
      });
      setSku('');
      setWeightOrSize('');
      setMrp('');
      setSellingPrice('');
      setStock('25');
      flash('Variant added');
      loadAll();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not add variant'));
    } finally {
      setAddingVariant(false);
    }
  };

  const toggleVariantActive = async (v: AdminVariant) => {
    if (!product) return;
    setError('');
    try {
      await productsService.updateVariant(product.id, v.id, { isActive: !v.isActive });
      loadAll();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not update variant'));
    }
  };

  const removeVariant = async (v: AdminVariant) => {
    if (!product) return;
    if (!window.confirm(`Delete SKU "${v.sku}"?`)) return;
    setError('');
    try {
      await productsService.deleteVariant(product.id, v.id);
      flash('Variant deleted');
      loadAll();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete variant'));
    }
  };

  const addImage = async (e: FormEvent) => {
    e.preventDefault();
    if (!product || !cdnUrl.trim()) {
      setError('Image URL is required');
      return;
    }
    setAddingImage(true);
    setError('');
    try {
      await productsService.addImage(product.id, {
        cdnUrl: cdnUrl.trim(),
        sortOrder: Number(sortOrder) || 0,
      });
      setCdnUrl('');
      setSortOrder(String((product.images?.length || 0) + 1));
      flash('Image added');
      loadAll();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not add image'));
    } finally {
      setAddingImage(false);
    }
  };

  const removeImage = async (imageId: string) => {
    if (!product) return;
    setError('');
    try {
      await productsService.deleteImage(product.id, imageId);
      flash('Image removed');
      loadAll();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete image'));
    }
  };

  const categoryOptions = useMemo(() => flattenCategoryOptions(categories), [categories]);

  return (
    <PermissionGate
      permission="products.view"
      fallback={<PageHeader title="Product Detail" description="You need products.view permission." />}
    >
      <div className="w-full space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/catalog/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0c831f] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Products
          </Link>
          {product ? (
            <StatusPill tone={product.isActive ? 'green' : 'neutral'}>
              {product.isActive ? 'Live on Storefront' : 'Inactive'}
            </StatusPill>
          ) : null}
        </div>

        {loading ? (
          <Card>
            <p className="py-8 text-center text-sm text-[var(--muted)]">Loading product editor...</p>
          </Card>
        ) : !product ? (
          <Card>
            <p className="py-8 text-center text-sm text-red-600">{error || 'Product not found'}</p>
          </Card>
        ) : (
          <>
            <Card padding="md" className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <CatalogThumb src={product.imageUrl} alt={product.name} size="lg" />
                <div>
                  <h1 className="text-xl font-bold text-[var(--foreground)]">{product.name}</h1>
                  <p className="text-xs text-[var(--muted)]">
                    PID: <span className="font-mono">{product.id}</span> ·{' '}
                    {product.variants.length} variant(s) · {product.images.length} image(s)
                  </p>
                </div>
              </div>
              <div className="flex rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-1">
                {(
                  [
                    { id: 'details', label: 'Details & Compliance' },
                    { id: 'variants', label: `Variants (${product.variants.length})` },
                    { id: 'images', label: `Images (${product.images.length})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      tab === t.id
                        ? 'bg-[#0c831f] text-white'
                        : 'text-[var(--muted-foreground)] hover:bg-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </Card>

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

            {tab === 'details' ? (
              <Card padding="md">
                <form onSubmit={(e) => void saveDetails(e)} className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Input label="Product Name" value={name} onChange={(e) => setName(e.target.value)} required />
                  <Input label="Slug" value={slug} onChange={(e) => setSlug(e.target.value)} required />
                  <div>
                    <label className="mb-1.5 block text-[13px] font-semibold text-[var(--foreground)]">
                      Category
                    </label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm outline-none focus:border-[var(--primary)]"
                    >
                      {categoryOptions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-semibold text-[var(--foreground)]">
                      Brand
                    </label>
                    <select
                      value={brandId}
                      onChange={(e) => setBrandId(e.target.value)}
                      className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm outline-none focus:border-[var(--primary)]"
                    >
                      <option value="">No Brand</option>
                      {brands.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-semibold text-[var(--foreground)]">
                      Dietary Type
                    </label>
                    <select
                      value={dietType}
                      onChange={(e) => setDietType(e.target.value)}
                      className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm outline-none focus:border-[var(--primary)]"
                    >
                      <option value="veg">Veg</option>
                      <option value="non_veg">Non-Veg</option>
                      <option value="egg">Egg</option>
                    </select>
                  </div>
                  <Input
                    label="Homepage Shelf Position (0 = first, blank = unpinned)"
                    type="number"
                    min={0}
                    value={shelfPosition}
                    onChange={(e) => setShelfPosition(e.target.value)}
                    placeholder="Leave blank or 0..15"
                  />
                  <div className="md:col-span-2">
                    <label className="mb-1.5 block text-[13px] font-semibold text-[var(--foreground)]">
                      Description
                    </label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white p-3 text-sm outline-none focus:border-[var(--primary)]"
                    />
                  </div>
                  <Input
                    label="Shelf Life (FSSAI / Blinkit)"
                    value={shelfLife}
                    onChange={(e) => setShelfLife(e.target.value)}
                    placeholder="6 months / 2 days refrigerated"
                  />
                  <Input
                    label="Storage Instructions"
                    value={storageInstructions}
                    onChange={(e) => setStorageInstructions(e.target.value)}
                    placeholder="Keep refrigerated below 4°C"
                  />
                  <div className="md:col-span-2">
                    <Input
                      label="Ingredients"
                      value={ingredients}
                      onChange={(e) => setIngredients(e.target.value)}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Input
                      label="Nutritional Info"
                      value={nutritionalInfo}
                      onChange={(e) => setNutritionalInfo(e.target.value)}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Input
                      label="Manufacturer Details"
                      value={manufacturerDetails}
                      onChange={(e) => setManufacturerDetails(e.target.value)}
                    />
                  </div>
                  <Input
                    label="Country of Origin"
                    value={countryOfOrigin}
                    onChange={(e) => setCountryOfOrigin(e.target.value)}
                    placeholder="India"
                  />
                  <div className="md:col-span-2">
                    <Input
                      label="Return Policy"
                      value={returnPolicy}
                      onChange={(e) => setReturnPolicy(e.target.value)}
                      placeholder="Only replacement or refund is permitted within 72 hours if the item is found damaged, expired, or incorrect."
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Input
                      label="Disclaimer"
                      value={disclaimer}
                      onChange={(e) => setDisclaimer(e.target.value)}
                      placeholder="Every effort is made to maintain accuracy of all information..."
                    />
                  </div>
                  <label className="flex items-center gap-2 text-sm font-medium text-[var(--foreground)]">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="h-4 w-4 accent-[#0c831f]"
                    />
                    Listing active on storefront
                  </label>
                  <div className="flex justify-end md:col-span-2">
                    <Button type="submit" loading={savingDetails}>
                      Save Details
                    </Button>
                  </div>
                </form>
              </Card>
            ) : null}

            {tab === 'variants' ? (
              <div className="space-y-5">
                <Card padding="none" className="overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-sm">
                      <thead className="border-b border-[var(--divider)] bg-[var(--surface-soft)] text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                        <tr>
                          <th className="px-4 py-3">SKU</th>
                          <th className="px-4 py-3">Pack Size</th>
                          <th className="px-4 py-3">MRP</th>
                          <th className="px-4 py-3">Selling Price</th>
                          <th className="px-4 py-3">Discount</th>
                          <th className="px-4 py-3">Stock</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Delete</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--divider)]">
                        {product.variants.map((v) => (
                          <tr key={v.id}>
                            <td className="px-4 py-3 font-mono text-xs font-semibold">{v.sku}</td>
                            <td className="px-4 py-3">{v.weightOrSize}</td>
                            <td className="px-4 py-3">₹{v.mrp}</td>
                            <td className="px-4 py-3 font-semibold text-[#0c831f]">₹{v.sellingPrice}</td>
                            <td className="px-4 py-3">{v.discountPercent}%</td>
                            <td className="px-4 py-3">{v.stock}</td>
                            <td className="px-4 py-3">
                              <button type="button" onClick={() => void toggleVariantActive(v)}>
                                <StatusPill tone={v.isActive ? 'green' : 'neutral'}>
                                  {v.isActive ? 'Active' : 'Inactive'}
                                </StatusPill>
                              </button>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => void removeVariant(v)}
                                className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>

                <Card padding="md">
                  <h2 className="mb-3 text-sm font-semibold text-[var(--foreground)]">Add New Variant / Pack Size</h2>
                  <form onSubmit={(e) => void addVariant(e)} className="grid grid-cols-1 gap-3 md:grid-cols-5">
                    <Input label="SKU" value={sku} onChange={(e) => setSku(e.target.value)} required />
                    <Input
                      label="Weight / Size"
                      value={weightOrSize}
                      onChange={(e) => setWeightOrSize(e.target.value)}
                      placeholder="1 L"
                      required
                    />
                    <Input label="MRP (₹)" type="number" step="0.01" value={mrp} onChange={(e) => setMrp(e.target.value)} required />
                    <Input
                      label="Selling Price (₹)"
                      type="number"
                      step="0.01"
                      value={sellingPrice}
                      onChange={(e) => setSellingPrice(e.target.value)}
                      required
                    />
                    <Input label="Stock" type="number" min={0} value={stock} onChange={(e) => setStock(e.target.value)} />
                    <div className="flex justify-end md:col-span-5">
                      <Button type="submit" loading={addingVariant} leftIcon={<Plus className="h-4 w-4" />}>
                        Add Variant
                      </Button>
                    </div>
                  </form>
                </Card>
              </div>
            ) : null}

            {tab === 'images' ? (
              <div className="space-y-5">
                <Card padding="md">
                  <h2 className="mb-3 text-sm font-semibold text-[var(--foreground)]">Add Product Image</h2>
                  <form onSubmit={(e) => void addImage(e)} className="grid grid-cols-1 gap-3 md:grid-cols-4">
                    <div className="md:col-span-3">
                      <ImageUrlOrUploadField
                        label="CDN Image URL"
                        value={cdnUrl}
                        onChange={setCdnUrl}
                        folder="products"
                      />
                    </div>
                    <Input
                      label="Sort Order"
                      type="number"
                      min={0}
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value)}
                    />
                    <div className="flex justify-end md:col-span-4">
                      <Button type="submit" loading={addingImage} leftIcon={<Plus className="h-4 w-4" />}>
                        Add Image
                      </Button>
                    </div>
                  </form>
                </Card>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                  {product.images.map((img) => (
                    <Card key={img.id} padding="sm" className="relative flex flex-col items-center gap-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.cdnUrl}
                        alt={product.name}
                        className="h-36 w-full rounded-xl bg-white object-contain p-2"
                      />
                      <div className="flex w-full items-center justify-between text-xs text-[var(--muted)]">
                        <span>Order #{img.sortOrder}</span>
                        <button
                          type="button"
                          onClick={() => void removeImage(img.id)}
                          className="rounded-lg border border-red-200 p-1 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>
    </PermissionGate>
  );
}
