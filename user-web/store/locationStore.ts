import { create } from 'zustand';
import { blinkitTokens } from '@/lib/design-tokens';

const STORAGE_KEY = 'bk_selected_location';

export interface SelectedLocation {
  label: string;
  fullAddress: string;
  lat: number;
  lng: number;
  etaMinutes: number;
  storeId?: string | null;
  storeName?: string | null;
  serviceable?: boolean;
}

interface LocationState {
  location: SelectedLocation | null;
  loading: boolean;
  setLocation: (location: SelectedLocation | null) => void;
  setLoading: (loading: boolean) => void;
  hydrateFromStorage: () => void;
}

/** Persisted in localStorage after mount so page refresh keeps the user's selected location. */
export const useLocationStore = create<LocationState>((set) => ({
  location: null,
  loading: false,
  setLocation: (location) => {
    if (typeof window !== 'undefined') {
      try {
        if (location) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(location));
        else window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* ignore storage quota errors */
      }
    }
    set({ location });
    if (location && location.storeId === undefined && typeof window !== 'undefined') {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
      void fetch(`${apiBase}/stores/nearest?lat=${encodeURIComponent(location.lat)}&lng=${encodeURIComponent(location.lng)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          const data = json?.data;
          if (!data) return;
          set((state) => {
            if (!state.location || state.location.lat !== location.lat || state.location.lng !== location.lng) {
              return state;
            }
            const updated: SelectedLocation = {
              ...state.location,
              storeId: data.store?.id || null,
              storeName: data.store?.name || null,
              serviceable: Boolean(data.serviceable),
              etaMinutes: data.etaMinutes ?? state.location.etaMinutes,
            };
            try {
              window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
            } catch {
              /* ignore */
            }
            return { location: updated };
          });
        })
        .catch(() => {});
    }
  },
  setLoading: (loading) => set({ loading }),
  hydrateFromStorage: () => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SelectedLocation>;
      if (
        parsed &&
        typeof parsed.fullAddress === 'string' &&
        Number.isFinite(parsed.lat) &&
        Number.isFinite(parsed.lng)
      ) {
        set({
          location: {
            label: parsed.label || 'Other',
            fullAddress: parsed.fullAddress,
            lat: Number(parsed.lat),
            lng: Number(parsed.lng),
            etaMinutes: Number(parsed.etaMinutes) || blinkitTokens.deliveryEtaMinutes,
          },
        });
      }
    } catch {
      /* ignore corrupt storage */
    }
  },
}));

export function buildSelectedLocation(input: {
  label: string;
  fullAddress: string;
  lat: number;
  lng: number;
  etaMinutes?: number;
}): SelectedLocation {
  return {
    label: input.label,
    fullAddress: input.fullAddress,
    lat: input.lat,
    lng: input.lng,
    etaMinutes: input.etaMinutes ?? blinkitTokens.deliveryEtaMinutes,
  };
}
