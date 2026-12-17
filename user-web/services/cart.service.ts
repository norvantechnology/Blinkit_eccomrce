import apiClient from '@/lib/api-client';
import type { ProductCard } from './products.service';

export type CartItem = {
  id: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  product: ProductCard;
  variant: NonNullable<ProductCard['variant']>;
};

export type CartBill = {
  itemTotal: number;
  deliveryFee: number;
  deliveryFeeBase?: number;
  packagingFee: number;
  platformFee: number;
  handlingFee: number;
  smallOrderFee: number;
  smallCartAbove?: number;
  surgeCharge?: number;
  surgeFreeAbove?: number;
  isHighDemandSurge?: boolean;
  taxAmount: number;
  discount: number;
  grandTotal: number;
  freeDeliveryAbove: number;
  currency: string;
};

export type Cart = {
  id: string | null;
  items: CartItem[];
  savedForLater: CartItem[];
  couponCode: string | null;
  couponInvalidReason: string | null;
  bill: CartBill;
  itemCount: number;
};

type ApiCartLine = {
  id: string;
  quantity: number;
  savedForLater?: boolean;
  lineTotal: number;
  variant: {
    id: string;
    sku: string;
    weightOrSize: string;
    mrp: number | null;
    sellingPrice: number | null;
    discountPercent: number | null;
    stock: number;
  };
  product: {
    id: string;
    name: string;
    slug: string;
    imageUrl: string | null;
    brand?: { id: string; name: string; logoUrl?: string | null } | null;
  };
};

type ApiCart = {
  id: string;
  couponCode?: string | null;
  couponInvalidReason?: string | null;
  items: ApiCartLine[];
  savedForLater?: ApiCartLine[];
  summary: {
    itemCount: number;
    subtotal: number;
    deliveryFee: number;
    deliveryFeeBase?: number;
    platformFee: number;
    handlingFee: number;
    smallOrderFee?: number;
    smallCartAbove?: number;
    surgeCharge?: number;
    surgeFreeAbove?: number;
    isHighDemandSurge?: boolean;
    taxAmount: number;
    discountAmount: number;
    freeDeliveryAbove?: number;
    total: number;
  };
};

function mapLine(item: ApiCartLine): CartItem {
  return {
    id: item.id,
    quantity: item.quantity,
    unitPrice: item.variant.sellingPrice ?? item.variant.mrp ?? 0,
    lineTotal: item.lineTotal,
    product: {
      id: item.product.id,
      name: item.product.name,
      slug: item.product.slug,
      imageUrl: item.product.imageUrl,
      brand: item.product.brand || null,
      category: null,
      variant: {
        id: item.variant.id,
        sku: item.variant.sku,
        weightOrSize: item.variant.weightOrSize,
        mrp: item.variant.mrp,
        sellingPrice: item.variant.sellingPrice,
        discountPercent: item.variant.discountPercent,
        stock: item.variant.stock,
      },
    },
    variant: {
      id: item.variant.id,
      sku: item.variant.sku,
      weightOrSize: item.variant.weightOrSize,
      mrp: item.variant.mrp,
      sellingPrice: item.variant.sellingPrice,
      discountPercent: item.variant.discountPercent,
      stock: item.variant.stock,
    },
  };
}

function emptyBill(): CartBill {
  return {
    itemTotal: 0,
    deliveryFee: 0,
    deliveryFeeBase: 35,
    packagingFee: 0,
    platformFee: 0,
    handlingFee: 0,
    smallOrderFee: 0,
    smallCartAbove: 99,
    surgeCharge: 0,
    surgeFreeAbove: 499,
    isHighDemandSurge: false,
    taxAmount: 0,
    discount: 0,
    grandTotal: 0,
    freeDeliveryAbove: 149,
    currency: 'INR',
  };
}

function normalizeCart(raw: ApiCart | null | undefined): Cart {
  if (!raw) {
    return {
      id: null,
      items: [],
      savedForLater: [],
      couponCode: null,
      couponInvalidReason: null,
      itemCount: 0,
      bill: emptyBill(),
    };
  }

  const items = (raw.items || []).map(mapLine);
  const savedForLater = (raw.savedForLater || []).map(mapLine);

  return {
    id: raw.id,
    items,
    savedForLater,
    couponCode: raw.couponCode || null,
    couponInvalidReason: raw.couponInvalidReason || null,
    itemCount: raw.summary?.itemCount ?? items.reduce((n, i) => n + i.quantity, 0),
    bill: {
      itemTotal: raw.summary?.subtotal ?? 0,
      deliveryFee: raw.summary?.deliveryFee ?? 0,
      deliveryFeeBase: raw.summary?.deliveryFeeBase ?? 35,
      // Blinkit-style fee naming: platform fee (not packaging)
      packagingFee: 0,
      platformFee: raw.summary?.platformFee ?? 0,
      handlingFee: raw.summary?.handlingFee ?? 0,
      smallOrderFee: raw.summary?.smallOrderFee ?? 0,
      smallCartAbove: raw.summary?.smallCartAbove ?? 99,
      surgeCharge: raw.summary?.surgeCharge ?? 0,
      surgeFreeAbove: raw.summary?.surgeFreeAbove ?? 499,
      isHighDemandSurge: Boolean(raw.summary?.isHighDemandSurge),
      taxAmount: raw.summary?.taxAmount ?? 0,
      discount: raw.summary?.discountAmount ?? 0,
      grandTotal: raw.summary?.total ?? 0,
      freeDeliveryAbove: raw.summary?.freeDeliveryAbove ?? 149,
      currency: 'INR',
    },
  };
}

function unwrapCart(data: unknown): ApiCart {
  const d = data as { cart?: ApiCart } & ApiCart;
  return (d?.cart || d) as ApiCart;
}

export const cartService = {
  async get(): Promise<Cart> {
    const { data } = await apiClient.get('/cart');
    return normalizeCart(unwrapCart(data.data));
  },
  async add(variantId: string, quantity = 1): Promise<Cart> {
    const { data } = await apiClient.post('/cart/items', { variantId, quantity });
    return normalizeCart(unwrapCart(data.data));
  },
  async update(itemId: string, quantity: number): Promise<Cart> {
    const { data } = await apiClient.patch(`/cart/items/${itemId}`, { quantity });
    return normalizeCart(unwrapCart(data.data));
  },
  async remove(itemId: string): Promise<Cart> {
    const { data } = await apiClient.delete(`/cart/items/${itemId}`);
    return normalizeCart(unwrapCart(data.data));
  },
  async clear(): Promise<Cart> {
    const { data } = await apiClient.delete('/cart');
    return normalizeCart(unwrapCart(data.data));
  },
  async saveForLater(itemId: string): Promise<Cart> {
    const { data } = await apiClient.patch(`/cart/items/${itemId}/save-for-later`);
    return normalizeCart(unwrapCart(data.data));
  },
  async applyCoupon(code: string): Promise<Cart> {
    const { data } = await apiClient.post('/cart/apply-coupon', { code });
    return normalizeCart(unwrapCart(data.data));
  },
  async removeCoupon(): Promise<Cart> {
    const { data } = await apiClient.delete('/cart/remove-coupon');
    return normalizeCart(unwrapCart(data.data));
  },
};

export const wishlistService = {
  async list(): Promise<{ items: { id: string; product: ProductCard; createdAt?: string }[] }> {
    const { data } = await apiClient.get('/wishlist');
    const rows = (data.data?.items || []) as {
      id: string;
      createdAt?: string;
      product: {
        id: string;
        name: string;
        slug: string;
        imageUrl: string | null;
        brand?: ProductCard['brand'];
      };
      variant: NonNullable<ProductCard['variant']>;
    }[];
    return {
      items: rows.map((row) => ({
        id: row.id,
        createdAt: row.createdAt,
        product: {
          id: row.product.id,
          name: row.product.name,
          slug: row.product.slug,
          imageUrl: row.product.imageUrl,
          brand: row.product.brand || null,
          category: null,
          variant: row.variant,
        },
      })),
    };
  },
  async add(variantId: string) {
    const { data } = await apiClient.post('/wishlist', { variantId });
    return data.data;
  },
  async remove(id: string) {
    const { data } = await apiClient.delete(`/wishlist/${id}`);
    return data.data;
  },
  async moveToCart(id: string) {
    const { data } = await apiClient.post(`/wishlist/${id}/move-to-cart`);
    return data.data;
  },
};
