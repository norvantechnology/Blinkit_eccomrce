'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { authService } from '@/services/auth.service';
import { useI18n } from '@/lib/i18n/useI18n';
import type { MessageKey } from '@/lib/i18n/messages';

type HubItem = {
  href?: string;
  labelKey: MessageKey;
  customChar?: string;
  wasabiClass?: string;
  onClick?: () => void;
};

function formatPhone(raw?: string) {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 10) return digits;
  return raw.replace(/^\+91\s?/, '');
}

function HubOption({ item, label }: { item: HubItem; label: string }) {
  const body = (
    <>
      <span className="ua-hub__icon-box" aria-hidden>
        {item.customChar ? (
          <span className="ua-hub__custom-ico">{item.customChar}</span>
        ) : item.wasabiClass ? (
          <span className={`ua-hub__wasabi-ico ${item.wasabiClass}`} />
        ) : null}
      </span>
      <span className="ua-hub__label">{label}</span>
    </>
  );

  if (item.onClick) {
    return (
      <button type="button" className="ua-hub__row" onClick={item.onClick}>
        {body}
      </button>
    );
  }

  return (
    <Link href={item.href || '#'} className="ua-hub__row">
      {body}
    </Link>
  );
}

/** Mobile `/account` hub - icons match provided screenshot shapes. */
export function AccountMobileHub() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { t, locale } = useI18n();
  const phone = formatPhone(user?.phone ?? undefined) || user?.email || '';

  const handleLogout = async () => {
    await authService.logout();
    logout();
    router.replace('/');
    router.refresh();
  };

  const infoItems: HubItem[] = [
    { href: '/account/orders', labelKey: 'account.orderHistory', customChar: 'O' },
    { href: '/account/addresses', labelKey: 'account.addressBook', customChar: 'j' },
    { href: '/account/wallet', labelKey: 'account.wallet', customChar: '(' },
    { href: '/account/prescriptions', labelKey: 'account.prescriptions', wasabiClass: 'icon-food-menu-line' },
    { href: '/account/gifts', labelKey: 'account.gifts', wasabiClass: 'icon-new_gift_card' },
  ];

  const accountItems: HubItem[] = [
    { href: '/account/privacy', labelKey: 'account.privacy', wasabiClass: 'icon-lock-line' },
    { labelKey: 'account.logout', customChar: '\u017D', onClick: () => void handleLogout() },
  ];

  return (
    <div className="ua-hub" key={locale} lang={locale}>
      <div className="ua-hub__phone">{phone}</div>
      <div className="ua-hub__section-label">{t('account.hub')}</div>
      <div className="ua-hub__list">
        {[...infoItems, ...accountItems].map((item) => (
          <HubOption
            key={`${locale}-${item.labelKey}`}
            item={item}
            label={item.labelKey === 'account.privacy' && locale === 'en' ? 'Account Privacy' : t(item.labelKey)}
          />
        ))}
      </div>
    </div>
  );
}
