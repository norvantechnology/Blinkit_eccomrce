'use client';

import { create } from 'zustand';
import { cartService, type Cart, type CartItem } from '@/services/cart.service';
import { useAuthStore } from '@/store/authStore';

const GUEST_CART_KEY = 'bk_guest_cart';

export type GuestItemPreview = {
  product: Pick<CartItem['product'], 'id' | 'name' | 'slug' | 'imageUrl' | 'brand'>;
  variant: CartItem['variant'];
};

function apiErrorMessage(e: unknown, fallback: string) {
  const data = (e as { response?: { data?: { message?: string; error?: { message?: string } } } })
    ?.response?.data;
  return data?.message || data?.error?.message || (e instanceof Error ? e.message : fallback);
}

type CartState = {
  cart: Cart | null;
  loading: boolean;
  mutating: boolean;
  error: string | null;
  tip: number;
  donate: boolean;
  setTip: (tip: number) => void;
  setDonate: (donate: boolean) => void;
  fetchCart: () => Promise<void>;
  syncGuestCart: () => Promise<void>;
  addItem: (variantId: string, quantity?: number, preview?: GuestItemPreview) => Promise<boolean>;
  updateItem: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  saveForLater: (itemId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<string | null>;
  removeCoupon: () => Promise<void>;
  clear: () => Promise<void>;
  reset: () => void;
};

const emptyCart = (): Cart => ({
  id: null,
  items: [],
  savedForLater: [],
  couponCode: null,
  couponInvalidReason: null,
  itemCount: 0,
  bill: {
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
  },
});

function readGuestItems(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function writeGuestItems(items: CartItem[]) {
  if (typeof window === 'undefined') return;
  try {
    if (items.length) window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
    else window.localStorage.removeItem(GUEST_CART_KEY);
  } catch {
    /* ignore storage quota errors */
  }
}

function buildGuestCart(items: CartItem[]): Cart {
  if (!items.length) return emptyCart();
  const normalized = items.map((item) => {
    const unitPrice = item.unitPrice || item.variant.sellingPrice || item.variant.mrp || 0;
    return {
      ...item,
      unitPrice,
      lineTotal: unitPrice * item.quantity,
    };
  });
  const itemTotal = normalized.reduce((s, i) => s + i.lineTotal, 0);
  const itemCount = normalized.reduce((s, i) => s + i.quantity, 0);
  const freeDeliveryAbove = 149;
  const deliveryFeeBase = 35;
  const deliveryFee = itemTotal >= freeDeliveryAbove ? 0 : deliveryFeeBase;
  const handlingFee = 14;
  const smallCartAbove = 99;
  const smallOrderFee = itemTotal < smallCartAbove ? 25 : 0;
  const grandTotal = itemTotal + deliveryFee + handlingFee + smallOrderFee;
  return {
    ...emptyCart(),
    items: normalized,
    itemCount,
    bill: {
      ...emptyCart().bill,
      itemTotal,
      deliveryFee,
      deliveryFeeBase,
      handlingFee,
      smallOrderFee,
      smallCartAbove,
      grandTotal,
      freeDeliveryAbove,
    },
  };
}

export const useCartStore = create<CartState>((set, get) => ({
  cart: null,
  loading: false,
  mutating: false,
  error: null,
  tip: 0,
  donate: false,

  setTip: (tip) => set({ tip: Math.max(0, Math.round(tip)) }),
  setDonate: (donate) => set({ donate }),

  reset: () => set({ cart: null, error: null, loading: false, mutating: false }),

  fetchCart: async () => {
    if (!useAuthStore.getState().user) {
      set({ cart: buildGuestCart(readGuestItems()), loading: false });
      return;
    }
    set({ loading: true, error: null });
    try {
      const cart = await cartService.get();
      set({ cart, loading: false });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to load cart';
      set({ loading: false, error: msg, cart: emptyCart() });
    }
  },

  syncGuestCart: async () => {
    if (!useAuthStore.getState().user) return;
    const guestItems = readGuestItems();
    if (guestItems.length) {
      for (const item of guestItems) {
        try {
          await cartService.add(item.variant.id, item.quantity);
        } catch {
          /* ignore out-of-stock or unavailable guest item during merge */
        }
      }
      writeGuestItems([]);
    }
    await get().fetchCart();
  },

  addItem: async (variantId, quantity = 1, preview) => {
    if (!useAuthStore.getState().user) {
      if (!preview) return false;
      const items = readGuestItems();
      const idx = items.findIndex((i) => i.variant.id === variantId);
      const unitPrice = preview.variant.sellingPrice ?? preview.variant.mrp ?? 0;
      if (idx >= 0) {
        const nextQty = Math.min(preview.variant.stock || 99, items[idx].quantity + quantity);
        items[idx] = { ...items[idx], quantity: nextQty, unitPrice, lineTotal: unitPrice * nextQty };
      } else {
        items.push({
          id: variantId,
          quantity,
          unitPrice,
          lineTotal: unitPrice * quantity,
          variant: preview.variant,
          product: preview.product as CartItem['product'],
        });
      }
      writeGuestItems(items);
      set({ cart: buildGuestCart(items), error: null });
      return true;
    }
    set({ mutating: true, error: null });
    try {
      const cart = await cartService.add(variantId, quantity);
      set({ cart, mutating: false });
      return true;
    } catch (e: unknown) {
      const msg = apiErrorMessage(e, 'Could not add to cart');
      set({ mutating: false, error: msg });
      return false;
    }
  },

  updateItem: async (itemId, quantity) => {
    if (!useAuthStore.getState().user) {
      const items = readGuestItems();
      const next =
        quantity <= 0
          ? items.filter((i) => i.id !== itemId && i.variant.id !== itemId)
          : items.map((i) =>
              i.id === itemId || i.variant.id === itemId
                ? { ...i, quantity, lineTotal: i.unitPrice * quantity }
                : i,
            );
      writeGuestItems(next);
      set({ cart: buildGuestCart(next) });
      return;
    }
    set({ mutating: true, error: null });
    try {
      const cart = await cartService.update(itemId, quantity);
      set({ cart, mutating: false });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Update failed';
      set({ mutating: false, error: msg });
      await get().fetchCart();
    }
  },

  removeItem: async (itemId) => {
    if (!useAuthStore.getState().user) {
      const next = readGuestItems().filter((i) => i.id !== itemId && i.variant.id !== itemId);
      writeGuestItems(next);
      set({ cart: buildGuestCart(next) });
      return;
    }
    set({ mutating: true, error: null });
    try {
      const cart = await cartService.remove(itemId);
      set({ cart, mutating: false });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Remove failed';
      set({ mutating: false, error: msg });
    }
  },

  saveForLater: async (itemId) => {
    if (!useAuthStore.getState().user) return;
    set({ mutating: true, error: null });
    try {
      const cart = await cartService.saveForLater(itemId);
      set({ cart, mutating: false });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Could not update item';
      set({ mutating: false, error: msg });
    }
  },

  applyCoupon: async (code) => {
    if (!useAuthStore.getState().user) return 'Login required';
    set({ mutating: true, error: null });
    try {
      const cart = await cartService.applyCoupon(code);
      set({ cart, mutating: false });
      return cart.couponInvalidReason;
    } catch (e: unknown) {
      const msg = apiErrorMessage(e, 'Invalid coupon');
      set({ mutating: false, error: msg });
      return msg;
    }
  },

  removeCoupon: async () => {
    if (!useAuthStore.getState().user) return;
    set({ mutating: true, error: null });
    try {
      const cart = await cartService.removeCoupon();
      set({ cart, mutating: false });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Could not remove coupon';
      set({ mutating: false, error: msg });
    }
  },

  clear: async () => {
    if (!useAuthStore.getState().user) return;
    set({ mutating: true });
    try {
      const cart = await cartService.clear();
      set({ cart, mutating: false });
    } catch {
      set({ mutating: false });
    }
  },
}));
