'use client';

import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

interface StoreLocationMapProps {
  lat: number;
  lng: number;
  radiusKm: number;
  onPick: (nextLat: number, nextLng: number) => void;
}

export function StoreLocationMap({ lat, lng, radiusKm, onPick }: StoreLocationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import('leaflet').Map | null>(null);
  const markerRef = useRef<import('leaflet').Marker | null>(null);
  const circleRef = useRef<import('leaflet').Circle | null>(null);
  const onPickRef = useRef(onPick);

  useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);

  useEffect(() => {
    let active = true;

    (async () => {
      const L = (await import('leaflet')).default;
      if (!active || !containerRef.current || mapRef.current) return;

      const safeLat = Number.isFinite(lat) ? lat : 23.0365;
      const safeLng = Number.isFinite(lng) ? lng : 72.5611;
      const safeRadiusM = Math.max(0.5, Number.isFinite(radiusKm) ? radiusKm : 5) * 1000;

      const map = L.map(containerRef.current, {
        center: [safeLat, safeLng],
        zoom: 12,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      const pinIcon = L.divIcon({
        className: 'bk-admin-store-pin',
        html: '<div style="width:20px;height:20px;border-radius:50%;background:#0c831f;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></div>',
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      const circle = L.circle([safeLat, safeLng], {
        radius: safeRadiusM,
        color: '#0c831f',
        weight: 2,
        fillColor: '#0c831f',
        fillOpacity: 0.12,
      }).addTo(map);

      const marker = L.marker([safeLat, safeLng], {
        icon: pinIcon,
        draggable: true,
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onPickRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });

      map.on('click', (e: import('leaflet').LeafletMouseEvent) => {
        const nextLat = Number(e.latlng.lat.toFixed(6));
        const nextLng = Number(e.latlng.lng.toFixed(6));
        onPickRef.current(nextLat, nextLng);
      });

      mapRef.current = map;
      markerRef.current = marker;
      circleRef.current = circle;
    })();

    return () => {
      active = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
        circleRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    const circle = circleRef.current;
    if (!map || !marker || !circle) return;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    const nextLatLng: [number, number] = [lat, lng];
    marker.setLatLng(nextLatLng);
    circle.setLatLng(nextLatLng);
    circle.setRadius(Math.max(0.5, Number.isFinite(radiusKm) ? radiusKm : 5) * 1000);
    map.panTo(nextLatLng, { animate: true });
  }, [lat, lng, radiusKm]);

  return (
    <div
      ref={containerRef}
      className="h-64 w-full overflow-hidden rounded-xl border border-[var(--border)] bg-slate-100"
    />
  );
}
