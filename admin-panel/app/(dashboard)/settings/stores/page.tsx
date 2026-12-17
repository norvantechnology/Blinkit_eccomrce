'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { LocateFixed, MapPin, Pencil, Plus, Search, X } from 'lucide-react';
import PermissionGate from '@/components/guards/PermissionGate';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { StatusPill, apiErrorMessage } from '@/components/catalog/CatalogUi';
import { StoreLocationMap } from '@/components/settings/StoreLocationMap';
import apiClient from '@/lib/api-client';
import { storesService, type AdminStoreRow } from '@/services/stores.service';

interface PlaceSuggestion {
  placeId: string;
  description: string;
  fullAddress?: string;
  lat: number | null;
  lng: number | null;
}

export default function DarkStoresPage() {
  const [stores, setStores] = useState<AdminStoreRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [lat, setLat] = useState('23.0365');
  const [lng, setLng] = useState('72.5611');
  const [radiusKm, setRadiusKm] = useState('8');
  const [minOrder, setMinOrder] = useState('99');
  const [contactPhone, setContactPhone] = useState('+919999999999');
  const [locQuery, setLocQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [locating, setLocating] = useState(false);
  const searchTimerRef = useRef<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const reload = () => {
    setLoading(true);
    storesService
      .list()
      .then(setStores)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load dark stores')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    storesService
      .list()
      .then(setStores)
      .catch((err) => setError(apiErrorMessage(err, 'Could not load dark stores')))
      .finally(() => setLoading(false));
  }, []);

  const reverseFillAddress = async (nextLat: number, nextLng: number) => {
    try {
      const { data } = await apiClient.get('/places/reverse', {
        params: { lat: nextLat, lng: nextLng },
      });
      const resolved = data?.data?.fullAddress;
      if (resolved) setAddress(resolved);
    } catch {
      // Keep existing address if reverse geocode is unavailable
    }
  };

  const handleMapPick = (nextLat: number, nextLng: number) => {
    setLat(String(nextLat));
    setLng(String(nextLng));
    void reverseFillAddress(nextLat, nextLng);
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        setLat(String(nextLat));
        setLng(String(nextLng));
        void reverseFillAddress(nextLat, nextLng).finally(() => setLocating(false));
      },
      () => {
        setLocating(false);
        setError('Unable to read current GPS location. Please allow location permission or click on the map.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleSearchPlace = (val: string) => {
    setLocQuery(val);
    if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
    if (val.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    searchTimerRef.current = window.setTimeout(async () => {
      try {
        const { data } = await apiClient.get('/places/search', { params: { q: val.trim() } });
        setSuggestions((data?.data?.results || []) as PlaceSuggestion[]);
      } catch {
        setSuggestions([]);
      }
    }, 300);
  };

  const pickSuggestion = (s: PlaceSuggestion) => {
    setLocQuery(s.description);
    setSuggestions([]);
    if (s.fullAddress || s.description) {
      setAddress(s.fullAddress || s.description);
    }
    if (s.lat != null && s.lng != null) {
      setLat(String(Number(s.lat.toFixed(6))));
      setLng(String(Number(s.lng.toFixed(6))));
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setAddress('');
    setLocQuery('');
    setSuggestions([]);
    setLat('23.0365');
    setLng('72.5611');
    setRadiusKm('8');
    setMinOrder('99');
    setContactPhone('+919999999999');
    setShowCreate(true);
  };

  const openEdit = (store: AdminStoreRow) => {
    setEditingId(store.id);
    setName(store.name);
    setAddress(store.address);
    setLocQuery('');
    setSuggestions([]);
    setLat(store.lat != null ? String(store.lat) : '23.0365');
    setLng(store.lng != null ? String(store.lng) : '72.5611');
    setRadiusKm(String(store.deliveryRadiusKm));
    setMinOrder(String(store.minOrderValue));
    setContactPhone(store.contactPhone || '+919999999999');
    setShowCreate(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: name.trim(),
        address: address.trim(),
        lat: Number(lat),
        lng: Number(lng),
        deliveryRadiusKm: Number(radiusKm) || 6,
        minOrderValue: Number(minOrder) || 99,
        contactPhone: contactPhone.trim() || '+919999999999',
      };
      if (editingId) {
        await storesService.update(editingId, payload);
        setMessage(`Updated ${payload.name}`);
      } else {
        await storesService.create(payload);
        setMessage('Dark store created & inventory cloned');
      }
      setEditingId(null);
      setName('');
      setAddress('');
      setShowCreate(false);
      reload();
    } catch (err) {
      setError(apiErrorMessage(err, editingId ? 'Failed to update dark store' : 'Failed to create dark store'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (store: AdminStoreRow) => {
    setError('');
    try {
      await storesService.update(store.id, { isActive: !store.isActive });
      setMessage(`${store.name} ${!store.isActive ? 'activated' : 'paused'}`);
      reload();
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to update store'));
    }
  };

  return (
    <PermissionGate permission="store.manage" fallback={<PageHeader title="Dark Stores" description="Permission required." />}>
      <div className="w-full space-y-5">
        <PageHeader
          title={`Dark Stores & Warehouses (${stores.length})`}
          description="Manage multi-warehouse locations, PostGIS delivery radii, and minimum order values."
        >
          <Button size="sm" onClick={() => (showCreate ? setShowCreate(false) : openCreate())}>
            {showCreate ? <X className="mr-1.5 h-4 w-4" /> : <Plus className="mr-1.5 h-4 w-4" />}
            {showCreate ? 'Close' : 'Add Dark Store'}
          </Button>
        </PageHeader>

        {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{message}</div> : null}
        {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</div> : null}

        {showCreate ? (
          <Card padding="lg">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2 rounded-xl border border-[var(--border)] bg-slate-50/60 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">Pick Live Store Location on Map</p>
                    <p className="text-xs text-[var(--muted)]">
                      Search an area, use live GPS, or click/drag the green pin on the map. The green circle previews your {Number(radiusKm) || 5} km delivery radius.
                    </p>
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={handleUseGps} disabled={locating}>
                    <LocateFixed className="mr-1.5 h-4 w-4 text-[#0c831f]" />
                    {locating ? 'Locating…' : 'Use Current GPS'}
                  </Button>
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--muted)]" />
                  <Input
                    value={locQuery}
                    onChange={(e) => handleSearchPlace(e.target.value)}
                    placeholder="Search store area / landmark (e.g. Satellite, Ahmedabad)..."
                    className="bg-white pl-9"
                  />
                  {suggestions.length > 0 ? (
                    <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-48 overflow-y-auto rounded-xl border border-[var(--border)] bg-white shadow-lg">
                      {suggestions.map((s) => (
                        <button
                          key={s.placeId}
                          type="button"
                          onClick={() => pickSuggestion(s)}
                          className="block w-full border-b border-[var(--border)] px-3 py-2 text-left text-xs hover:bg-slate-50 last:border-b-0"
                        >
                          {s.description}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>

                <StoreLocationMap
                  lat={Number(lat)}
                  lng={Number(lng)}
                  radiusKm={Number(radiusKm) || 5}
                  onPick={handleMapPick}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input label="Store Name *" value={name} onChange={(e) => setName(e.target.value)} placeholder="Tapi Grocery - Vadodara" required />
                <Input label="Full Address *" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Alkapuri, Vadodara, Gujarat" required />
                <Input label="Contact Phone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="+919999999999" />
                <Input label="Latitude *" type="number" step="any" value={lat} onChange={(e) => setLat(e.target.value)} required />
                <Input label="Longitude *" type="number" step="any" value={lng} onChange={(e) => setLng(e.target.value)} required />
                <Input label="Delivery Radius (km)" type="number" step="any" min="1" value={radiusKm} onChange={(e) => setRadiusKm(e.target.value)} required />
                <Input label="Min Order (₹)" type="number" min="0" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} required />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={() => { setShowCreate(false); setEditingId(null); }}>Cancel</Button>
                <Button type="submit" disabled={saving}>
                  {saving ? (editingId ? 'Saving…' : 'Creating…') : (editingId ? 'Save Changes' : 'Create Dark Store')}
                </Button>
              </div>
            </form>
          </Card>
        ) : null}

        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-slate-50 text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Dark Store</th>
                  <th className="px-4 py-3">Coordinates</th>
                  <th className="px-4 py-3">Radius</th>
                  <th className="px-4 py-3">Min Order</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {loading ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-[var(--muted)]">Loading dark stores…</td></tr>
                ) : (
                  stores.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[var(--foreground)]">{s.name}</p>
                        <p className="text-xs text-[var(--muted)]">{s.address}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-[var(--muted)]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#0c831f]" />
                          {s.lat?.toFixed(4)}, {s.lng?.toFixed(4)}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium">{s.deliveryRadiusKm} km</td>
                      <td className="px-4 py-3 font-medium">₹{s.minOrderValue}</td>
                      <td className="px-4 py-3">
                        <StatusPill tone={s.isActive ? 'green' : 'red'}>{s.isActive ? 'Active' : 'Paused'}</StatusPill>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => openEdit(s)}>
                            <Pencil className="mr-1.5 h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button size="sm" variant="secondary" onClick={() => void toggleActive(s)}>
                            {s.isActive ? 'Pause' : 'Activate'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </PermissionGate>
  );
}

