import apiClient from '@/lib/api-client';

export type ProductBrand = { id: string; name: string; logoUrl?: string | null };
export type ProductCategory = { id: string; name: string; slug: string };
export type ProductVariant = {
  id: string;
  sku: string;
  weightOrSize: string;
  mrp: number | null;
  sellingPrice: number | null;
  discountPercent: number | null;
  stock: number;
  isActive?: boolean;
};

export type ProductCard = {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  brand: ProductBrand | null;
  category: ProductCategory | null;
  variant: ProductVariant | null;
  variants?: ProductVariant[];
};

export type ProductAttribute = {
  label: string;
  value: string;
  collapsed?: boolean;
};

export type ProductDetail = ProductCard & {
  description?: string | null;
  nutritionalInfo?: string | null;
  ingredients?: string | null;
  shelfLife?: string | null;
  storageInstructions?: string | null;
  manufacturerDetails?: string | null;
  dietType?: 'veg' | 'non_veg' | 'egg' | string | null;
  attributes?: ProductAttribute[] | null;
  images?: { id: string; cdnUrl: string; sortOrder: number }[];
  variants?: ProductVariant[];
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  parentId?: string | null;
  sortOrder?: number;
  children?: Category[];
};

export type Brand = {
  id: string;
  name: string;
  logoUrl?: string | null;
};

export type HomeFeed = {
  banners: {
    hero: { id: string; title: string; subtitle?: string | null; imageUrl: string; linkUrl?: string | null }[];
    promos: { id: string; title: string; subtitle?: string | null; imageUrl: string; linkUrl?: string | null }[];
  };
  categories: Category[];
  shelves: { id: string; title: string; products: ProductCard[] }[];
};

export type Pagination = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export const homeService = {
  async feed(): Promise<HomeFeed> {
    const { data } = await apiClient.get('/home/feed');
    return data.data as HomeFeed;
  },
};

export const productsService = {
  async list(params: {
    category?: string;
    brand?: string;
    q?: string;
    sort?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<{ products: ProductCard[]; pagination: Pagination }> {
    const { data } = await apiClient.get('/products', { params });
    return data.data;
  },

  async get(idOrSlug: string): Promise<ProductDetail> {
    const { data } = await apiClient.get(`/products/${encodeURIComponent(idOrSlug)}`);
    return data.data.product as ProductDetail;
  },

  async related(id: string, kind: 'related' | 'frequently-bought-together' | 'substitutes' = 'related') {
    const { data } = await apiClient.get(`/products/${encodeURIComponent(id)}/${kind}`);
    return (data.data.products || []) as ProductCard[];
  },

  async categories(): Promise<Category[]> {
    const { data } = await apiClient.get('/categories');
    return (data.data.categories || []) as Category[];
  },

  async subcategories(idOrSlug: string): Promise<Category[]> {
    const { data } = await apiClient.get(
      `/categories/${encodeURIComponent(idOrSlug)}/subcategories`,
    );
    return (data.data.categories || data.data.subcategories || []) as Category[];
  },

  async brands(): Promise<Brand[]> {
    const { data } = await apiClient.get('/brands');
    return (data.data.brands || []) as Brand[];
  },
};

export const searchService = {
  async search(q: string, page = 1, limit = 24, sort?: string, recordHistory = true) {
    const { data } = await apiClient.get('/search', {
      params: {
        q,
        page,
        limit,
        ...(sort && sort !== 'relevance' ? { sort } : {}),
        ...(recordHistory ? {} : { recordHistory: false }),
      },
    });
    return data.data as { products: ProductCard[]; pagination: Pagination; correctedQuery?: string | null };
  },
  async suggestions(q: string) {
    const { data } = await apiClient.get('/search/suggestions', { params: { q } });
    return (data.data.suggestions || []) as { id: string; text: string; slug: string; image?: string | null }[];
  },
  async popular() {
    const { data } = await apiClient.get('/search/popular');
    return (data.data.popular || []) as { query: string; count: number }[];
  },
  async recent(): Promise<string[]> {
    const { data } = await apiClient.get('/search/recent');
    const rows = data.data.recent || [];
    // Backend may return string[] or { query }[]
    return (rows as Array<string | { query: string }>)
      .map((r) => (typeof r === 'string' ? r : r.query))
      .filter(Boolean);
  },
  async clearRecent(): Promise<void> {
    await apiClient.delete('/search/recent');
  },
};
