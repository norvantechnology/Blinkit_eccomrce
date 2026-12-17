'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';

/** Keep cart in sync after auth hydration / login / logout. */
export function CartHydration() {
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const syncGuestCart = useCartStore((s) => s.syncGuestCart);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      void fetchCart();
      return;
    }
    void syncGuestCart();
  }, [hydrated, user, fetchCart, syncGuestCart]);

  return null;
}
