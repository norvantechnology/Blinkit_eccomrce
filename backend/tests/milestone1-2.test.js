const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/database');
const env = require('../src/config/env');
const { getPointCoords } = require('../src/utils/geo');

describe('Milestone 1 & 2 E2E Integration Tests (Profile, Serviceability, Addresses, Catalogue, Search, Cart, Wishlist)', () => {
  const TEST_PHONE = '+919876543299';
  let userToken = '';
  let userId = '';

  let storeCoords = { lat: 21.1702, lng: 72.8311 };
  let testProduct = null;
  let testVariant = null;
  let testCategory = null;
  let testCouponCode = '';
  let createdCouponId = null;

  beforeAll(async () => {
    // 1. Clean slate for isolated test phone
    await prisma.user.deleteMany({ where: { phone: TEST_PHONE } });

    // 2. Authenticate via OTP flow
    const sendRes = await request(app).post('/api/v1/auth/otp/send').send({ phone: TEST_PHONE });
    expect(sendRes.statusCode).toBe(200);

    const verifyRes = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ phone: TEST_PHONE, otp: '123456' });
    expect(verifyRes.statusCode).toBe(200);
    userToken = verifyRes.body.data.tokens.accessToken;
    userId = verifyRes.body.data.user.id;

    // 3. Read store coordinates for accurate PostGIS serviceability testing
    if (env.defaultStoreId) {
      const coords = await getPointCoords('stores', env.defaultStoreId);
      if (coords) {
        storeCoords = { lat: Number(coords.lat), lng: Number(coords.lng) };
      }
    }

    // 4. Pick an active in-stock product variant & category from catalog
    const prodRes = await request(app).get('/api/v1/products?limit=20');
    expect(prodRes.statusCode).toBe(200);
    const products = prodRes.body.data.products || [];
    for (const p of products) {
      if (p.variant && Number(p.variant.stock) > 0) {
        testProduct = p;
        testVariant = p.variant;
        break;
      }
    }
    expect(testProduct).toBeTruthy();
    expect(testVariant).toBeTruthy();

    const catRes = await request(app).get('/api/v1/categories');
    expect(catRes.statusCode).toBe(200);
    testCategory = (catRes.body.data.categories || [])[0] || null;
    expect(testCategory).toBeTruthy();

    // 5. Find or seed a small-threshold test coupon for cart bill tests
    const now = new Date();
    const existingCoupon = await prisma.coupon.findFirst({
      where: {
        storeId: env.defaultStoreId,
        isActive: true,
        validFrom: { lte: now },
        validTo: { gte: now },
        minOrderValue: { lte: 1 },
      },
    });
    if (existingCoupon) {
      testCouponCode = existingCoupon.code;
    } else {
      const created = await prisma.coupon.create({
        data: {
          storeId: env.defaultStoreId,
          code: 'M12TEST10',
          description: 'Milestone 1-2 automated test coupon',
          discountType: 'flat',
          discountValue: 10,
          minOrderValue: 1,
          validFrom: new Date(now.getTime() - 60_000),
          validTo: new Date(now.getTime() + 86_400_000),
          isActive: true,
        },
      });
      createdCouponId = created.id;
      testCouponCode = created.code;
    }
  });

  afterAll(async () => {
    if (userId) {
      await prisma.cart.deleteMany({ where: { userId } });
      await prisma.wishlist.deleteMany({ where: { userId } });
      await prisma.searchHistory.deleteMany({ where: { userId } });
      await prisma.address.deleteMany({ where: { userId } });
      await prisma.user.deleteMany({ where: { id: userId } });
    }
    if (createdCouponId) {
      await prisma.coupon.deleteMany({ where: { id: createdCouponId } });
    }
  });

  // ── Milestone 1: Profile & Language ──────────────────────────────────────────
  describe('Milestone 1 — Profile & Preferences', () => {
    test('GET /api/v1/users/me returns current authenticated user', async () => {
      const res = await request(app)
        .get('/api/v1/users/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.user.phone).toBe(TEST_PHONE);
    });

    test('PATCH /api/v1/users/me updates name & email and persists', async () => {
      const patchRes = await request(app)
        .patch('/api/v1/users/me')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Milestone Tester', email: 'm12tester@example.com' });

      expect(patchRes.statusCode).toBe(200);
      expect(patchRes.body.data.user.name).toBe('Milestone Tester');
      expect(patchRes.body.data.user.email).toBe('m12tester@example.com');
    });

    test('PATCH /api/v1/users/me/language updates languagePref (hi -> en)', async () => {
      const hiRes = await request(app)
        .patch('/api/v1/users/me/language')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ languagePref: 'hi' });

      expect(hiRes.statusCode).toBe(200);
      expect(hiRes.body.data.user.languagePref).toBe('hi');

      const enRes = await request(app)
        .patch('/api/v1/users/me/language')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ languagePref: 'en' });

      expect(enRes.statusCode).toBe(200);
      expect(enRes.body.data.user.languagePref).toBe('en');
    });
  });

  // ── Milestone 1: Serviceability & Address Book ───────────────────────────────
  describe('Milestone 1 — PostGIS Serviceability & Addresses CRUD', () => {
    let homeAddressId = '';
    let workAddressId = '';

    test('GET /api/v1/places/serviceability reports serviceable in-zone & unserviceable far coords', async () => {
      const inZone = await request(app).get(
        `/api/v1/places/serviceability?lat=${storeCoords.lat}&lng=${storeCoords.lng}`,
      );
      expect(inZone.statusCode).toBe(200);
      expect(inZone.body.data.serviceable).toBe(true);
      expect(inZone.body.data.etaMinutes).toBeGreaterThan(0);

      const farOut = await request(app).get('/api/v1/places/serviceability?lat=28.6139&lng=77.209');
      expect(farOut.statusCode).toBe(200);
      // Only unserviceable if dark store isn't right at Delhi
      if (Math.abs(storeCoords.lat - 28.6139) > 1) {
        expect(farOut.body.data.serviceable).toBe(false);
      }
    });

    test('POST / GET / PATCH / default / DELETE address book lifecycle works', async () => {
      const createHome = await request(app)
        .post('/api/v1/addresses')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          label: 'home',
          fullAddress: 'Flat 202, Tapi Greens, Surat',
          lat: storeCoords.lat,
          lng: storeCoords.lng,
          landmark: 'Near Main Gate',
          isDefault: true,
        });
      expect(createHome.statusCode).toBe(201);
      homeAddressId = createHome.body.data.address.id;
      expect(createHome.body.data.address.isDefault).toBe(true);

      const createWork = await request(app)
        .post('/api/v1/addresses')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          label: 'work',
          fullAddress: 'Floor 4, Commerce Hub, Surat',
          lat: storeCoords.lat,
          lng: storeCoords.lng,
          landmark: 'Beside Clock Tower',
          isDefault: false,
        });
      expect(createWork.statusCode).toBe(201);
      workAddressId = createWork.body.data.address.id;

      const listRes = await request(app)
        .get('/api/v1/addresses')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listRes.statusCode).toBe(200);
      expect(listRes.body.data.addresses.length).toBeGreaterThanOrEqual(2);

      const patchRes = await request(app)
        .patch(`/api/v1/addresses/${workAddressId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ landmark: 'Updated Wing B' });
      expect(patchRes.statusCode).toBe(200);
      expect(patchRes.body.data.address.landmark).toBe('Updated Wing B');

      const defRes = await request(app)
        .patch(`/api/v1/addresses/${workAddressId}/default`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(defRes.statusCode).toBe(200);
      expect(defRes.body.data.address.isDefault).toBe(true);

      const delWork = await request(app)
        .delete(`/api/v1/addresses/${workAddressId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(delWork.statusCode).toBe(200);

      const delHome = await request(app)
        .delete(`/api/v1/addresses/${homeAddressId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(delHome.statusCode).toBe(200);
    });
  });

  // ── Milestone 2: Catalogue, Categories, Products & PDP ───────────────────────
  describe('Milestone 2 — Catalogue, Categories, Products & PDP', () => {
    test('GET /api/v1/home/feed returns banners, categories and shelves', async () => {
      const res = await request(app).get('/api/v1/home/feed');
      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.data.categories)).toBe(true);
      expect(Array.isArray(res.body.data.shelves)).toBe(true);
      expect(res.body.data.categories.length).toBeGreaterThan(0);
    });

    test('GET /api/v1/categories & /:id/subcategories return category hierarchy', async () => {
      const res = await request(app).get('/api/v1/categories');
      expect(res.statusCode).toBe(200);
      expect(res.body.data.categories.length).toBeGreaterThan(0);

      const subRes = await request(app).get(`/api/v1/categories/${testCategory.id}/subcategories`);
      expect(subRes.statusCode).toBe(200);
      expect(Array.isArray(subRes.body.data.categories)).toBe(true);
    });

    test('GET /api/v1/products supports sort=price_asc and pagination', async () => {
      const res = await request(app).get('/api/v1/products?sort=price_asc&limit=10');
      expect(res.statusCode).toBe(200);
      const list = res.body.data.products;
      expect(list.length).toBeGreaterThan(0);
      expect(res.body.data.pagination.limit).toBe(10);
    });

    test('GET /api/v1/products/:slug returns full PDP details and /:id/related works', async () => {
      const pdpRes = await request(app).get(`/api/v1/products/${testProduct.slug}`);
      expect(pdpRes.statusCode).toBe(200);
      expect(pdpRes.body.data.product.id).toBe(testProduct.id);
      expect(Array.isArray(pdpRes.body.data.product.variants)).toBe(true);

      const relRes = await request(app).get(`/api/v1/products/${testProduct.id}/related`);
      expect(relRes.statusCode).toBe(200);
      expect(Array.isArray(relRes.body.data.products)).toBe(true);
    });
  });

  // ── Milestone 2: Search, Sort, Suggestions, Recent History ───────────────────
  describe('Milestone 2 — Search, Suggestions, Popular & Recent History', () => {
    test('Search query records recent search for authenticated user and supports sort & clear', async () => {
      const keyword = testProduct.name.split(/\s+/)[0].replace(/[^a-zA-Z0-9]/g, '') || 'milk';

      const searchRes = await request(app)
        .get(`/api/v1/search?q=${encodeURIComponent(keyword)}&sort=price_asc`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(searchRes.statusCode).toBe(200);
      expect(Array.isArray(searchRes.body.data.products)).toBe(true);

      const sugRes = await request(app).get(
        `/api/v1/search/suggestions?q=${encodeURIComponent(keyword.slice(0, 2) || 'mi')}`,
      );
      expect(sugRes.statusCode).toBe(200);
      expect(Array.isArray(sugRes.body.data.suggestions)).toBe(true);

      const popRes = await request(app).get('/api/v1/search/popular');
      expect(popRes.statusCode).toBe(200);
      expect(Array.isArray(popRes.body.data.popular)).toBe(true);

      const recentRes = await request(app)
        .get('/api/v1/search/recent')
        .set('Authorization', `Bearer ${userToken}`);
      expect(recentRes.statusCode).toBe(200);
      expect(recentRes.body.data.recent.length).toBeGreaterThan(0);

      const clearRes = await request(app)
        .delete('/api/v1/search/recent')
        .set('Authorization', `Bearer ${userToken}`);
      expect(clearRes.statusCode).toBe(200);

      const emptyRecent = await request(app)
        .get('/api/v1/search/recent')
        .set('Authorization', `Bearer ${userToken}`);
      expect(emptyRecent.statusCode).toBe(200);
      expect(emptyRecent.body.data.recent).toEqual([]);
    });
  });

  // ── Milestone 2: Cart CRUD, Bill Summary, Coupon & Save-for-Later ────────────
  describe('Milestone 2 — Cart CRUD, Coupon & Save-for-Later', () => {
    let cartItemId = '';

    test('Add, update quantity, toggle save-for-later, apply/remove coupon, and delete cart item', async () => {
      const addRes = await request(app)
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ variantId: testVariant.id, quantity: 1 });

      expect(addRes.statusCode).toBe(201);
      const addedCart = addRes.body.data.cart;
      expect(addedCart.items.length).toBe(1);
      expect(addedCart.summary.subtotal).toBeGreaterThan(0);
      expect(addedCart.summary.total).toBeGreaterThan(0);
      cartItemId = addedCart.items[0].id;

      // Update quantity to 2 (if stock permits, else verify at least valid qty)
      const targetQty = Number(testVariant.stock) >= 2 ? 2 : 1;
      const updRes = await request(app)
        .patch(`/api/v1/cart/items/${cartItemId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: targetQty });
      expect(updRes.statusCode).toBe(200);
      expect(updRes.body.data.cart.items[0].quantity).toBe(targetQty);

      // Save for later -> moves to savedForLater
      const saveRes = await request(app)
        .patch(`/api/v1/cart/items/${cartItemId}/save-for-later`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(saveRes.statusCode).toBe(200);
      expect(saveRes.body.data.cart.savedForLater.length).toBe(1);
      expect(saveRes.body.data.cart.items.length).toBe(0);

      // Move back from savedForLater -> active cart
      const moveBackRes = await request(app)
        .patch(`/api/v1/cart/items/${cartItemId}/save-for-later`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(moveBackRes.statusCode).toBe(200);
      expect(moveBackRes.body.data.cart.items.length).toBe(1);

      // Apply & remove coupon
      const applyRes = await request(app)
        .post('/api/v1/cart/apply-coupon')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ code: testCouponCode });
      expect(applyRes.statusCode).toBe(200);
      expect(applyRes.body.data.cart.couponCode).toBe(testCouponCode);

      const remCoupon = await request(app)
        .delete('/api/v1/cart/remove-coupon')
        .set('Authorization', `Bearer ${userToken}`);
      expect(remCoupon.statusCode).toBe(200);
      expect(remCoupon.body.data.cart.couponCode).toBeNull();

      // Remove item -> empty cart
      const delRes = await request(app)
        .delete(`/api/v1/cart/items/${cartItemId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(delRes.statusCode).toBe(200);
      expect(delRes.body.data.cart.items.length).toBe(0);
      expect(delRes.body.data.cart.summary.total).toBe(0);
    });
  });

  // ── Milestone 2: Wishlist CRUD & Move-to-Cart ────────────────────────────────
  describe('Milestone 2 — Wishlist CRUD & Move-to-Cart', () => {
    test('Add to wishlist, list, move to cart, re-add and remove cleanly', async () => {
      const addRes = await request(app)
        .post('/api/v1/wishlist')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ variantId: testVariant.id });
      expect(addRes.statusCode).toBe(201);
      const wishlistId = addRes.body.data.item.id;

      const listRes = await request(app)
        .get('/api/v1/wishlist')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listRes.statusCode).toBe(200);
      expect(listRes.body.data.items.some((i) => i.id === wishlistId)).toBe(true);

      const moveRes = await request(app)
        .post(`/api/v1/wishlist/${wishlistId}/move-to-cart`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(moveRes.statusCode).toBe(200);
      expect(moveRes.body.data.cart.items.some((i) => i.variant.id === testVariant.id)).toBe(true);

      // Re-add and test explicit delete
      const addAgain = await request(app)
        .post('/api/v1/wishlist')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ variantId: testVariant.id });
      expect(addAgain.statusCode).toBe(201);

      const removeRes = await request(app)
        .delete(`/api/v1/wishlist/${addAgain.body.data.item.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(removeRes.statusCode).toBe(200);
    });
  });
});
