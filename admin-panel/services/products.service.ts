import apiClient from '@/lib/api-client';

export interface AdminCategoryChild {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  children?: AdminCategoryChild[];
}

export interface CategoryInput {
  name: string;
  slug?: string;
  imageUrl?: string | null;
  parentId?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

export interface AdminBrand {
  id: string;
  name: string;
  logoUrl: string | null;
  isActive: boolean;
}

export interface BrandInput {
  name: string;
  logoUrl?: string | null;
  isActive?: boolean;
}

export interface AdminVariant {
  id: string;
  sku: string;
  weightOrSize: string;
  mrp: number;
  sellingPrice: number;
  discountPercent: number;
  stock: number;
  isActive: boolean;
}

export interface VariantInput {
  sku: string;
  weightOrSize: string;
  mrp: number;
  sellingPrice: number;
  discountPercent?: number;
  stock?: number;
  isActive?: boolean;
}

export interface AdminProductImage {
  id: string;
  cdnUrl: string;
  sortOrder: number;
  variantId: string | null;
}

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  description: string | null;
  nutritionalInfo: string | null;
  ingredients: string | null;
  shelfLife: string | null;
  storageInstructions: string | null;
  manufacturerDetails: string | null;
  dietType?: string | null;
  attributes?: Record<string, string> | Array<{ label?: string; name?: string; key?: string; value?: string }> | null;
  shelfPosition?: number | null;
  isActive: boolean;
  brand: { id: string; name: string; logoUrl?: string | null } | null;
  category: { id: string; name: string; slug: string } | null;
  variant: AdminVariant | null;
  variants: AdminVariant[];
  images: AdminProductImage[];
}

export interface ProductCreateInput {
  name: string;
  slug?: string;
  categoryId: string;
  brandId?: string | null;
  description?: string | null;
  nutritionalInfo?: string | null;
  ingredients?: string | null;
  shelfLife?: string | null;
  storageInstructions?: string | null;
  manufacturerDetails?: string | null;
  dietType?: string | null;
  attributes?: Record<string, string> | Array<{ label?: string; name?: string; key?: string; value?: string }> | null;
  shelfPosition?: number | null;
  isActive?: boolean;
  imageUrl?: string;
  images?: string[];
  variant?: {
    sku: string;
    weightOrSize: string;
    mrp: number;
    sellingPrice: number;
    stock?: number;
  };
}

export type ProductUpdateInput = Omit<Partial<ProductCreateInput>, 'imageUrl' | 'variant'>;

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface InventoryRow {
  id: string;
  variantId: string;
  quantityAvailable: number;
  quantityReserved: number;
  lowStockThreshold: number;
  sku: string | null;
  weightOrSize: string | null;
  mrp: number | null;
  sellingPrice: number | null;
  updatedAt: string;
  product: { id: string; name: string; slug: string } | null;
}

export const categoriesService = {
  list: async () => {
    const { data } = await apiClient.get('/admin/categories');
    return data.data.categories as AdminCategory[];
  },
  create: async (input: CategoryInput) => {
    const { data } = await apiClient.post('/admin/categories', input);
    return data.data.category as AdminCategory;
  },
  update: async (id: string, input: Partial<CategoryInput>) => {
    const { data } = await apiClient.patch(`/admin/categories/${id}`, input);
    return data.data.category as AdminCategory;
  },
  remove: async (id: string) => {
    await apiClient.delete(`/admin/categories/${id}`);
  },
  listSubcategories: async (parentId: string) => {
    const { data } = await apiClient.get(`/admin/categories/${parentId}/subcategories`);
    return data.data.categories as AdminCategory[];
  },
  createSubcategory: async (parentId: string, input: CategoryInput) => {
    const { data } = await apiClient.post(`/admin/categories/${parentId}/subcategories`, input);
    return data.data.category as AdminCategory;
  },
};

export const brandsService = {
  list: async () => {
    const { data } = await apiClient.get('/admin/brands');
    return data.data.brands as AdminBrand[];
  },
  create: async (input: BrandInput) => {
    const { data } = await apiClient.post('/admin/brands', input);
    return data.data.brand as AdminBrand;
  },
  update: async (id: string, input: Partial<BrandInput>) => {
    const { data } = await apiClient.patch(`/admin/brands/${id}`, input);
    return data.data.brand as AdminBrand;
  },
  remove: async (id: string) => {
    await apiClient.delete(`/admin/brands/${id}`);
  },
};

export const productsService = {
  list: async (params?: {
    q?: string;
    category?: string;
    brand?: string;
    sort?: 'price_asc' | 'price_desc' | 'discount' | 'newest' | 'name';
    page?: number;
    limit?: number;
  }) => {
    const { data } = await apiClient.get('/admin/products', { params });
    return data.data as { products: AdminProduct[]; pagination: PaginationMeta };
  },
  getById: async (id: string) => {
    const { data } = await apiClient.get(`/admin/products/${id}`);
    return data.data.product as AdminProduct;
  },
  create: async (input: ProductCreateInput) => {
    const { data } = await apiClient.post('/admin/products', input);
    return data.data.product as AdminProduct;
  },
  update: async (id: string, input: ProductUpdateInput) => {
    const { data } = await apiClient.patch(`/admin/products/${id}`, input);
    return data.data.product as AdminProduct;
  },
  remove: async (id: string) => {
    await apiClient.delete(`/admin/products/${id}`);
  },
  createVariant: async (productId: string, input: VariantInput) => {
    const { data } = await apiClient.post(`/admin/products/${productId}/variants`, input);
    return data.data.variant as AdminVariant;
  },
  updateVariant: async (productId: string, variantId: string, input: Partial<VariantInput>) => {
    const { data } = await apiClient.patch(`/admin/products/${productId}/variants/${variantId}`, input);
    return data.data.variant as AdminVariant;
  },
  deleteVariant: async (productId: string, variantId: string) => {
    await apiClient.delete(`/admin/products/${productId}/variants/${variantId}`);
  },
  addImage: async (
    productId: string,
    input: { cdnUrl: string; s3Key?: string | null; variantId?: string | null; sortOrder?: number },
  ) => {
    const { data } = await apiClient.post(`/admin/products/${productId}/images`, input);
    return data.data.image as AdminProductImage;
  },
  deleteImage: async (productId: string, imageId: string) => {
    await apiClient.delete(`/admin/products/${productId}/images/${imageId}`);
  },
};

export const inventoryService = {
  list: async () => {
    const { data } = await apiClient.get('/admin/inventory');
    return data.data.inventory as InventoryRow[];
  },
  adjust: async (
    variantId: string,
    input: { quantityAvailable?: number; delta?: number; lowStockThreshold?: number },
  ) => {
    const { data } = await apiClient.patch(`/admin/inventory/${variantId}/adjust`, input);
    return data.data.inventory as InventoryRow;
  },
};
