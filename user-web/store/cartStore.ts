'use client';

import { create } from 'zustand';
import { cartService, type Cart } from '@/services/cart.service';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';

type CartState = {
  cart: Cart | null;
  loading: boolean;
  mutating: boolean;
  error: string | null;
  fetchCart: () => Promise<void>;
  addItem: (variantId: string, quantity?: number) => Promise<boolean>;
  updateItem: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clear: () => Promise<void>;
  reset: () => void;
};

const emptyCart = (): Cart => ({
  id: null,
  items: [],
  itemCount: 0,
  bill: {
    itemTotal: 0,
    deliveryFee: 0,
    packagingFee: 0,
    handlingFee: 0,
    smallOrderFee: 0,
    taxAmount: 0,
    discount: 0,
    grandTotal: 0,
    freeDeliveryAbove: 199,
    currency: 'INR',
  },
});

export const useCartStore = create<CartState>((set, get) => ({
  cart: null,
  loading: false,
  mutating: false,
  error: null,

  reset: () => set({ cart: null, error: null, loading: false, mutating: false }),

  fetchCart: async () => {
    if (!useAuthStore.getState().user) {
      set({ cart: emptyCart(), loading: false });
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

  addItem: async (variantId, quantity = 1) => {
    if (!useAuthStore.getState().user) {
      useUiStore.getState().setLoginOpen(true);
      return false;
    }
    set({ mutating: true, error: null });
    try {
      const cart = await cartService.add(variantId, quantity);
      set({ cart, mutating: false });
      return true;
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message ||
        (e instanceof Error ? e.message : 'Could not add to cart');
      set({ mutating: false, error: msg });
      return false;
    }
  },

  updateItem: async (itemId, quantity) => {
    if (!useAuthStore.getState().user) return;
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
    if (!useAuthStore.getState().user) return;
    set({ mutating: true, error: null });
    try {
      const cart = await cartService.remove(itemId);
      set({ cart, mutating: false });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Remove failed';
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
