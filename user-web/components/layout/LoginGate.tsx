'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useUiStore } from '@/store/uiStore';

/** When cart/wishlist ask for auth, route to Blinkit login overlay. */
export function LoginGate() {
  const loginOpen = useUiStore((s) => s.loginOpen);
  const setLoginOpen = useUiStore((s) => s.setLoginOpen);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loginOpen) return;
    setLoginOpen(false);
    if (pathname.startsWith('/login')) return;
    const redirect = encodeURIComponent(pathname || '/');
    router.push(`/login?redirect=${redirect}`);
  }, [loginOpen, setLoginOpen, router, pathname]);

  return null;
}
