'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { LocationBar } from '@/components/layout/LocationBar';
import { SearchBar } from '@/components/layout/SearchBar';
import { ProfileButton } from '@/components/layout/ProfileButton';
import { CartButton, MobileCartBar } from '@/components/layout/CartButton';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { useI18n } from '@/lib/i18n/useI18n';
import { cn } from '@/lib/utils';
import '@/styles/blinkit-chrome.css';

/**
 * Blinkit header - CSS media queries own show/hide (do NOT mix Tailwind hidden/flex
 * with .bk-header__row { display:flex } or both layouts render).
 */
export function Header() {
  const { t } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const isFaq = pathname === '/faq';
  const isAccount = pathname.startsWith('/account');
  const isSearch = pathname === '/search';
  const isCompactMobile =
    pathname.startsWith('/c/') ||
    pathname.startsWith('/pr/') ||
    pathname === '/cart' ||
    pathname === '/wishlist' ||
    pathname === '/checkout' ||
    pathname === '/cooking-ideas' ||
    pathname.startsWith('/recipe/');
  const hideAccountSearch = isAccount;
  const locationPickerOpen = useUiStore((s) => s.locationPickerOpen);
  const accountDropdownOpen = useUiStore((s) => s.accountDropdownOpen);
  const setAccountDropdownOpen = useUiStore((s) => s.setAccountDropdownOpen);

  if (isFaq) return null;

  return (
    <header
      className={cn(
        'bk-header',
        isSearch && 'bk-header--search',
        locationPickerOpen && 'bk-header--location-open',
        !locationPickerOpen && accountDropdownOpen && 'bk-header--dropdown-open',
        hideAccountSearch && 'bk-header--no-search',
        !locationPickerOpen && !accountDropdownOpen && 'z-[1000]',
      )}
    >
      {accountDropdownOpen ? (
        <button
          type="button"
          className="header__overlay bk-dim-overlay"
          style={{ backgroundColor: 'rgba(50, 50, 50, 0.7)' }}
          aria-label="Close account menu"
          onClick={() => setAccountDropdownOpen(false)}
        />
      ) : null}

      {/* Mobile account - back + location + search icon + search bar (Blinkit) */}
      {isAccount && (
        <div className="bk-header__row bk-header__row--mobile bk-header__row--account">
          <div className="bk-header__mobile-account">
            <MobileAccountChrome />
          </div>
          {hideAccountSearch ? null : <SearchBar />}
        </div>
      )}

      {/* Mobile compact header for PLP (/c/*), PDP (/pr/*), and Cart (/cart) */}
      {!isAccount && !isSearch && isCompactMobile && (
        <div className="bk-header__row bk-header__row--mobile bk-header__row--compact">
          <button
            type="button"
            className="bk-mobile-back"
            aria-label="Back"
            onClick={() => {
              if (typeof window !== 'undefined' && window.history.length > 1) router.back();
              else router.push('/');
            }}
          >
            <span className="bk-mobile-icon-glyph" aria-hidden>
              {'\u0153'}
            </span>
          </button>
          {pathname === '/cart' ? (
            <span className="bk-mobile-compact-title">{t('header.cart')}</span>
          ) : (
            <div className="bk-mobile-compact-loc">
              <LocationBar />
            </div>
          )}
          <Link href="/search" className="bk-mobile-search-ico" aria-label="Search">
            <span className="bk-mobile-icon-glyph" aria-hidden>
              !
            </span>
          </Link>
        </div>
      )}

      {/* Mobile home - only ≤1020px */}
      {!isAccount && !isSearch && !isCompactMobile && (
        <div className="bk-header__row bk-header__row--mobile">
          <div className="bk-header__mobile-top">
            <LocationBar />
            <div className="bk-header__right">
              <MobileProfileIcon />
            </div>
          </div>
          <SearchBar />
        </div>
      )}

      {/* Desktop - only ≥1021px — Blinkit: logo | location | search | Account | Cart (no EN) */}
      <div className="bk-header__row bk-header__row--desktop">
        <div className="bk-header__left">
          <BrandLogo />
          <div className="bk-divider-v" aria-hidden />
          <LocationBar />
        </div>
        <SearchBar />
        <div className="bk-header__right">
          <ProfileButton />
          <CartButton />
        </div>
      </div>

      <MobileCartBar />
    </header>
  );
}

function MobileProfileIcon() {
  const user = useAuthStore((s) => s.user);
  const href = user ? '/account' : '/login?redirect=/';
  return (
    <Link href={href} className="bk-profile bk-profile--icon" aria-label="Account">
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M16 5.33317C10.1089 5.33317 5.33329 10.1088 5.33329 15.9998C5.33329 21.8909 10.1089 26.6665 16 26.6665C21.891 26.6665 26.6666 21.8909 26.6666 15.9998C26.6666 10.1088 21.891 5.33317 16 5.33317ZM2.66663 15.9998C2.66663 8.63604 8.63616 2.6665 16 2.6665C23.3638 2.6665 29.3333 8.63604 29.3333 15.9998C29.3333 23.3636 23.3638 29.3332 16 29.3332C8.63616 29.3332 2.66663 23.3636 2.66663 15.9998Z"
          fill="black"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M16 10.6667C14.5272 10.6667 13.3333 11.8606 13.3333 13.3333C13.3333 14.8061 14.5272 16 16 16C17.4727 16 18.6666 14.8061 18.6666 13.3333C18.6666 11.8606 17.4727 10.6667 16 10.6667ZM10.6666 13.3333C10.6666 10.3878 13.0544 8 16 8C18.9455 8 21.3333 10.3878 21.3333 13.3333C21.3333 16.2789 18.9455 18.6667 16 18.6667C13.0544 18.6667 10.6666 16.2789 10.6666 13.3333Z"
          fill="black"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M11.2674 23.2783C10.3653 23.6502 9.8256 24.2056 9.46237 25.1467C9.19724 25.8337 8.42539 26.1757 7.73839 25.9106C7.0514 25.6454 6.70941 24.8736 6.97455 24.1866C7.59355 22.5827 8.65364 21.4714 10.2512 20.8129C11.7534 20.1936 13.6722 20 15.9998 20C18.3392 20 20.2689 20.1812 21.775 20.7938C23.3847 21.4487 24.4443 22.5677 25.0551 24.1993C25.3132 24.8889 24.9634 25.6572 24.2737 25.9154C23.5841 26.1735 22.8157 25.8237 22.5576 25.1341C22.199 24.176 21.666 23.6284 20.7702 23.2639C19.7707 22.8573 18.2817 22.6667 15.9998 22.6667C13.7457 22.6667 12.2649 22.8671 11.2674 23.2783Z"
          fill="black"
        />
      </svg>
    </Link>
  );
}

function MobileAccountChrome() {
  const router = useRouter();
  const pathname = usePathname();

  const back = () => {
    if (pathname === '/account' || pathname === '/account/') {
      router.push('/');
      return;
    }
    // Prefer real browser history so nested account pages return correctly
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
      return;
    }
    if (pathname.startsWith('/account/profile')) {
      router.replace('/account/settings');
      return;
    }
    router.replace('/account');
  };

  return (
    <>
      <button
        type="button"
        onClick={back}
        className="bk-mobile-back"
        aria-label="Back"
      >
        <span className="bk-mobile-icon-glyph" aria-hidden>
          {'\u0153'}
        </span>
      </button>
      <div className="bk-mobile-compact-loc">
        <LocationBar />
      </div>
      <Link
        href="/search"
        className="bk-mobile-search-ico"
        aria-label="Search"
      >
        <span className="bk-mobile-icon-glyph" aria-hidden>
          !
        </span>
      </Link>
    </>
  );
}
