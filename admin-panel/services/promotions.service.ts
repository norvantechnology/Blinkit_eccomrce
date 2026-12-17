import apiClient from '@/lib/api-client';

export type BannerPlacement = 'home_hero' | 'home_promo' | 'category' | 'search';

export interface AdminBanner {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  linkUrl: string | null;
  placement: BannerPlacement;
  sortOrder: number;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
}

export interface BannerInput {
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  linkUrl?: string | null;
  placement: BannerPlacement;
  sortOrder?: number;
  isActive?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
}

export const bannersService = {
  list: async () => {
    const { data } = await apiClient.get('/admin/banners');
    return data.data.banners as AdminBanner[];
  },
  create: async (input: BannerInput) => {
    const { data } = await apiClient.post('/admin/banners', input);
    return data.data.banner as AdminBanner;
  },
  update: async (id: string, input: Partial<BannerInput>) => {
    const { data } = await apiClient.patch(`/admin/banners/${id}`, input);
    return data.data.banner as AdminBanner;
  },
  remove: async (id: string) => {
    await apiClient.delete(`/admin/banners/${id}`);
  },
};

export interface AdminCoupon {
  id: string;
  code: string;
  description: string | null;
  discountType: 'flat' | 'percent';
  discountValue: number;
  maxDiscount: number | null;
  minOrderValue: number;
  usageLimitPerUser: number;
  totalUsageLimit: number | null;
  usedCount: number;
  validFrom: string;
  validTo: string;
  isActive: boolean;
}

export interface CouponInput {
  code: string;
  description?: string | null;
  discountType: 'flat' | 'percent';
  discountValue: number;
  maxDiscount?: number | null;
  minOrderValue?: number;
  usageLimitPerUser?: number;
  totalUsageLimit?: number | null;
  validFrom?: string;
  validTo?: string;
  isActive?: boolean;
}

export interface AdminDealRow {
  variantId: string;
  sku: string;
  weightOrSize: string;
  mrp: number;
  sellingPrice: number;
  discountPercent: number;
  stock: number;
  isActive: boolean;
  product: {
    id: string;
    name: string;
    slug: string;
    categoryName: string | null;
    imageUrl: string | null;
  } | null;
}

export const couponsService = {
  list: async () => {
    const { data } = await apiClient.get('/admin/coupons');
    return data.data.coupons as AdminCoupon[];
  },
  create: async (input: CouponInput) => {
    const { data } = await apiClient.post('/admin/coupons', input);
    return data.data.coupon as AdminCoupon;
  },
  update: async (id: string, input: Partial<CouponInput>) => {
    const { data } = await apiClient.patch(`/admin/coupons/${id}`, input);
    return data.data.coupon as AdminCoupon;
  },
  remove: async (id: string) => {
    await apiClient.delete(`/admin/coupons/${id}`);
  },
};

export const dealsService = {
  list: async () => {
    const { data } = await apiClient.get('/admin/deals');
    return data.data.deals as AdminDealRow[];
  },
  updatePrice: async (variantId: string, sellingPrice: number) => {
    const { data } = await apiClient.patch(`/admin/deals/${variantId}`, { sellingPrice });
    return data.data.deal;
  },
};
