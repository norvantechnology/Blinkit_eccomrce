'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { AddressModal } from '@/components/account/AddressModal';
import { addressesService, type Address } from '@/services/addresses.service';
import { getApiErrorMessage } from '@/lib/auth';
import { buildSelectedLocation, useLocationStore } from '@/store/locationStore';
import { useI18n } from '@/lib/i18n/useI18n';
import type { MessageKey } from '@/lib/i18n/messages';

/** Live Blinkit CDN icons (v5 light) - same URLs as blinkit.com */
const ICON = {
  home: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=90/layout-engine/v2/2025-02/address_home_icon_v5/address_home_icon_v5_light.png',
  work: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=90/layout-engine/v2/2025-02/address_work_icon_v5/address_work_icon_v5_light.png',
  other: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/icons/address/address-other.png',
} as const;

function labelKey(label: Address['label']): MessageKey {
  if (label === 'home') return 'location.home';
  if (label === 'work') return 'location.work';
  return 'location.other';
}

function iconSrc(label: Address['label']) {
  if (label === 'home') return ICON.home;
  if (label === 'work') return ICON.work;
  return ICON.other;
}

/** Exact Blinkit /account/addresses DOM (UserAddressesV2 + AddressCard). */
function AddressesPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const setLocation = useLocationStore((s) => s.setLocation);
  const { t } = useI18n();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const clearAddressQuery = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (!params.has('edit') && !params.has('add')) return;
    params.delete('edit');
    params.delete('add');
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await addressesService.list();
      setAddresses(list);
      return list;
    } catch (err) {
      setError(getApiErrorMessage(err, t('addresses.loadFailed')));
      return [] as Address[];
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load();
    }, 0);
    const onChanged = () => void load();
    window.addEventListener('bk:addresses-changed', onChanged);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('bk:addresses-changed', onChanged);
    };
  }, [load]);

  /** Deep-link from Change Location edit/add → open modal, then strip query so Back won't reopen it */
  useEffect(() => {
    const editId = searchParams.get('edit');
    const add = searchParams.get('add');
    if (!editId && add !== '1') return;

    let cancelled = false;
    void (async () => {
      let list = addresses;
      if (list.length === 0) {
        try {
          list = await addressesService.list();
          if (!cancelled) setAddresses(list);
        } catch {
          if (!cancelled) clearAddressQuery();
          return;
        }
      }
      if (cancelled) return;

      if (editId) {
        const found = list.find((a) => a.id === editId) ?? null;
        if (found) {
          setEditing(found);
          setModalOpen(true);
          clearAddressQuery();
        } else {
          clearAddressQuery();
        }
        return;
      }

      setEditing(null);
      setModalOpen(true);
      clearAddressQuery();
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open only when query changes
  }, [searchParams]);

  useEffect(() => {
    if (!menuId) return;
    const close = () => {
      setMenuId(null);
      setConfirmId(null);
    };
    // React's root listener is on document too, so stopPropagation inside the menu can't stop this.
    // composedPath: the clicked node (e.g. Cancel) may already be unmounted by the time this runs.
    const onClick = (e: globalThis.MouseEvent) => {
      const inside = e
        .composedPath()
        .some(
          (n) =>
            n instanceof Element &&
            n.matches('.ua-card__menu-pop, .AddressCard__TooltipIcon-sc-1v9p7y9-1'),
        );
      if (!inside) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuId]);

  const syncHeaderLocation = (addr: Address) => {
    if (!addr.isDefault) return;
    if (addr.lat == null || addr.lng == null) return;
    setLocation(
      buildSelectedLocation({
        label: addr.label === 'home' ? 'Home' : addr.label === 'work' ? 'Work' : 'Other',
        fullAddress: addr.fullAddress,
        lat: addr.lat,
        lng: addr.lng,
      }),
    );
  };

  const openAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (addr: Address) => {
    setEditing(addr);
    setModalOpen(true);
    setMenuId(null);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    clearAddressQuery();
  };

  const handleSaved = async (addr: Address) => {
    syncHeaderLocation(addr);
    await load();
  };

  const handleDefault = async (id: string) => {
    setMenuId(null);
    try {
      const updated = await addressesService.setDefault(id);
      syncHeaderLocation({ ...updated, isDefault: true });
      await load();
    } catch (err) {
      setError(getApiErrorMessage(err, t('addresses.defaultFailed')));
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await addressesService.remove(id);
      setMenuId(null);
      setConfirmId(null);
      await load();
    } catch (err) {
      setError(getApiErrorMessage(err, t('addresses.deleteFailed')));
    } finally {
      setDeletingId(null);
    }
  };

  if (!loading && addresses.length === 0) {
    return (
      <>
        <div className="no-address">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt={t('addresses.emptyTitle')}
            src="https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/images/no-saved-addresses.png"
            width={224}
            height={224}
          />
          <div className="no-address__heading">{t('addresses.emptyTitle')}</div>
          <div className="no-address__sub-heading">{t('addresses.emptyBody')}</div>
          <button
            type="button"
            className="btn"
            data-test-id="add-new-address-button"
            onClick={openAdd}
          >
            {t('addresses.addNew')}
          </button>
        </div>
        {error ? <div className="ua-error">{error}</div> : null}
        <AddressModal
          open={modalOpen}
          onClose={closeModal}
          editing={editing}
          onSaved={handleSaved}
        />
      </>
    );
  }

  return (
    <div className="UserAddressesV2__UserAddressesWrapper-sc-bnlqpe-3 icnSoU">
      <div className="UserAddressesV2__MyAddresses-sc-bnlqpe-1 ZgErW my-addresses">
        <div className="UserAddressesV2__MyAddressTitle-sc-bnlqpe-5 bVQOWk">{t('addresses.title')}</div>

        <div className="UserAddressesV2__MyAddressLableContainer-sc-bnlqpe-4 fA-DOkf">
          <div className="UserAddressesV2__AddAddressLinkContainer-sc-bnlqpe-6 gcOdsi">
            <div
              data-test-id="add-new-address"
              className="UserAddressesV2__AddAddressLink-sc-bnlqpe-9 eaZfsM"
              role="button"
              tabIndex={0}
              onClick={openAdd}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openAdd();
                }
              }}
            >
              <div className="UserAddressesV2__AddIconContainer-sc-bnlqpe-8 fMgxzu">
                <span
                  className="icon-plus tw-inline-flex"
                  role="img"
                  data-pf="reset"
                  style={{ fontSize: 12 }}
                />
              </div>
              <span className="UserAddressesV2__AddAddressText">{t('addresses.add')}</span>
            </div>
          </div>
        </div>

        {error ? <div className="ua-error">{error}</div> : null}

        <div className="UserAddressesV2__AddressCardsContainer-sc-bnlqpe-0 hQbPyu">
          {loading ? (
            <>
              <div className="AddressCard__CardContainer-sc-1v9p7y9-3 jYQcBy blinkit-shimmer" style={{ height: 52 }} />
              <div className="AddressCard__CardContainer-sc-1v9p7y9-3 jYQcBy blinkit-shimmer" style={{ height: 52 }} />
            </>
          ) : (
            addresses.map((addr) => (
              <div key={addr.id} className="AddressCard__CardContainer-sc-1v9p7y9-3 jYQcBy">
                <div
                  className="Imagestyles__ImageContainer-sc-1u3ccmn-0 kGyXMV"
                  style={{ width: 40, height: 40 }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={iconSrc(addr.label)}
                    alt={t(labelKey(addr.label))}
                    width={40}
                    height={40}
                    loading="lazy"
                    style={{
                      borderRadius: 0,
                      objectFit: 'fill',
                      cursor: 'default',
                    }}
                  />
                </div>
                <div className="AddressCard__AddressDetails-sc-1v9p7y9-4 kaAnRm">
                  <div className="AddressCard__AddressLabel-sc-1v9p7y9-5 fgjWho">
                    <span className="AddressCard__AddressLabelText-sc-1v9p7y9-6 mxNpW">
                      {t(labelKey(addr.label))}
                    </span>
                  </div>
                  <span className="AddressCard__DisplayAddress-sc-1v9p7y9-8 caIBbB">
                    {addr.fullAddress}
                  </span>
                </div>
                <div className="AddressCard__TooltipContainer-sc-1v9p7y9-0 hzYeJY">
                  <a
                    className="AddressCard__TooltipIcon-sc-1v9p7y9-1 kiZofv"
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setMenuId((id) => (id === addr.id ? null : addr.id));
                      setConfirmId(null);
                    }}
                  >
                    Ý
                  </a>
                  {menuId === addr.id ? (
                    <div
                      className="AddressCard__AddressItemActions-sc-1v9p7y9-2 ua-card__menu-pop"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button type="button" onClick={() => openEdit(addr)}>
                        {t('addresses.edit')}
                      </button>
                      {!addr.isDefault ? (
                        <button type="button" onClick={() => handleDefault(addr.id)}>
                          {t('addresses.default')}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        aria-expanded={confirmId === addr.id}
                        onClick={() => setConfirmId(addr.id)}
                      >
                        {t('addresses.delete')}
                      </button>
                      {confirmId === addr.id ? (
                        <div className="ua-del-tip" role="alertdialog" aria-live="polite">
                          <div className="ua-del-tip__arrow" aria-hidden />
                          <div className="ua-del-tip__inner">
                            <div>{t('addresses.deleteConfirmLong')}</div>
                            <button
                              type="button"
                              className="ua-del-tip__btn"
                              data-test-id="btn-confirm-delete-address"
                              disabled={deletingId === addr.id}
                              onClick={() => handleDelete(addr.id)}
                            >
                              {t('addresses.delete')}
                            </button>
                            <button
                              type="button"
                              className="ua-del-tip__btn ua-del-tip__btn--cancel"
                              data-test-id="btn-cancel-delete-address"
                              disabled={deletingId === addr.id}
                              onClick={() => setConfirmId(null)}
                            >
                              {t('addresses.cancel')}
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <AddressModal
        open={modalOpen}
        onClose={closeModal}
        editing={editing}
        onSaved={handleSaved}
      />
    </div>
  );
}

export default function AddressesPage() {
  const { t } = useI18n();
  return (
    <Suspense
      fallback={
        <div className="UserAddressesV2__UserAddressesWrapper-sc-bnlqpe-3 icnSoU">
          <div className="UserAddressesV2__MyAddresses-sc-bnlqpe-1 ZgErW my-addresses">
            <div className="UserAddressesV2__MyAddressTitle-sc-bnlqpe-5 bVQOWk">{t('addresses.title')}</div>
            <div className="UserAddressesV2__AddressCardsContainer-sc-bnlqpe-0 hQbPyu">
              <div
                className="AddressCard__CardContainer-sc-1v9p7y9-3 jYQcBy blinkit-shimmer"
                style={{ height: 52 }}
              />
            </div>
          </div>
        </div>
      }
    >
      <AddressesPageContent />
    </Suspense>
  );
}
