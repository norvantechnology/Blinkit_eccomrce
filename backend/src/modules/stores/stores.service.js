const crypto = require('crypto');
const prisma = require('../../config/database');
const env = require('../../config/env');
const { AppError } = require('../../utils/errors');

const toNum = (v, fallback = 0) => (v == null ? fallback : Number(v));

const formatStore = (row) => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  address: row.address,
  lat: row.lat != null ? Number(row.lat) : null,
  lng: row.lng != null ? Number(row.lng) : null,
  contactPhone: row.contact_phone ?? row.contactPhone ?? '',
  contactEmail: row.contact_email ?? row.contactEmail ?? '',
  deliveryRadiusKm: toNum(row.delivery_radius_km ?? row.deliveryRadiusKm, 5),
  minOrderValue: toNum(row.min_order_value ?? row.minOrderValue, 99),
  isActive: row.is_active ?? row.isActive ?? true,
  distanceKm: row.distance_km != null ? Math.round(Number(row.distance_km) * 100) / 100 : null,
});

const listStores = async ({ includeInactive = false } = {}) => {
  const rows = await prisma.$queryRawUnsafe(`
    SELECT
      id, name, slug, address,
      ST_Y(location::geometry) AS lat,
      ST_X(location::geometry) AS lng,
      contact_phone, contact_email,
      delivery_radius_km, min_order_value, is_active
    FROM stores
    ${includeInactive ? '' : 'WHERE is_active = true'}
    ORDER BY created_at ASC
  `);
  return rows.map(formatStore);
};

const findNearestStore = async (rawLat, rawLng) => {
  const lat = Number(rawLat);
  const lng = Number(rawLng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new AppError('Valid lat and lng query parameters are required', 400);
  }

  const rows = await prisma.$queryRawUnsafe(
    `
    SELECT
      id, name, slug, address,
      ST_Y(location::geometry) AS lat,
      ST_X(location::geometry) AS lng,
      contact_phone, contact_email,
      delivery_radius_km, min_order_value, is_active,
      ST_Distance(location, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography) / 1000.0 AS distance_km
    FROM stores
    WHERE is_active = true
    ORDER BY distance_km ASC
    LIMIT 1
    `,
    lng,
    lat,
  );

  if (!rows.length) {
    return { serviceable: false, store: null, etaMinutes: null, distanceKm: null };
  }

  const nearest = formatStore(rows[0]);
  const serviceable = nearest.distanceKm != null && nearest.distanceKm <= nearest.deliveryRadiusKm;
  const etaMinutes = serviceable
    ? Math.max(8, Math.min(25, Math.round(8 + (nearest.distanceKm || 0) * 2)))
    : null;

  return {
    serviceable,
    store: nearest,
    distanceKm: nearest.distanceKm,
    etaMinutes,
  };
};

const createStore = async (body) => {
  const name = String(body.name || '').trim();
  const address = String(body.address || '').trim();
  const lat = Number(body.lat);
  const lng = Number(body.lng);
  const deliveryRadiusKm = Number(body.deliveryRadiusKm) || 6;
  const minOrderValue = Number(body.minOrderValue) || 99;
  const contactPhone = String(body.contactPhone || '+919999999999').trim();
  const contactEmail = String(body.contactEmail || 'store@tapigrocery.com').trim();

  if (!name || !address || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new AppError('name, address, lat, and lng are required', 400);
  }

  const baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'store';
  const slug = `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`;
  const id = crypto.randomUUID();

  await prisma.$executeRawUnsafe(
    `
    INSERT INTO stores (
      id, name, slug, address, location, contact_phone, contact_email,
      delivery_radius_km, min_order_value, is_active, timezone, currency, created_at, updated_at
    ) VALUES (
      $1::uuid, $2, $3, $4,
      ST_SetSRID(ST_MakePoint($5, $6), 4326)::geography,
      $7, $8, $9, $10, true, 'Asia/Kolkata', 'INR', NOW(), NOW()
    )
    `,
    id,
    name,
    slug,
    address,
    lng,
    lat,
    contactPhone,
    contactEmail,
    deliveryRadiusKm,
    minOrderValue,
  );

  // Clone baseline inventory rows from default store so the new dark store is immediately stocked
  if (env.defaultStoreId) {
    await prisma.$executeRawUnsafe(
      `
      INSERT INTO inventory (id, variant_id, store_id, quantity_available, low_stock_threshold, updated_at)
      SELECT gen_random_uuid(), variant_id, $1::uuid, quantity_available, low_stock_threshold, NOW()
      FROM inventory
      WHERE store_id = $2::uuid
      ON CONFLICT (variant_id, store_id) DO NOTHING
      `,
      id,
      env.defaultStoreId,
    );
  }

  const all = await listStores({ includeInactive: true });
  return all.find((s) => s.id === id);
};

const updateStore = async (id, body) => {
  const existing = await prisma.store.findUnique({ where: { id } });
  if (!existing) throw new AppError('Store not found', 404);

  await prisma.store.update({
    where: { id },
    data: {
      ...(body.name !== undefined && { name: String(body.name).trim() }),
      ...(body.address !== undefined && { address: String(body.address).trim() }),
      ...(body.deliveryRadiusKm !== undefined && { deliveryRadiusKm: Number(body.deliveryRadiusKm) }),
      ...(body.minOrderValue !== undefined && { minOrderValue: Number(body.minOrderValue) }),
      ...(body.isActive !== undefined && { isActive: Boolean(body.isActive) }),
      ...(body.contactPhone !== undefined && { contactPhone: String(body.contactPhone).trim() }),
    },
  });

  if (body.lat != null && body.lng != null && Number.isFinite(Number(body.lat)) && Number.isFinite(Number(body.lng))) {
    await prisma.$executeRawUnsafe(
      `UPDATE stores SET location = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, updated_at = NOW() WHERE id = $3::uuid`,
      Number(body.lng),
      Number(body.lat),
      id,
    );
  }

  const all = await listStores({ includeInactive: true });
  return all.find((s) => s.id === id);
};

module.exports = {
  listStores,
  findNearestStore,
  createStore,
  updateStore,
};
