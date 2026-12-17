const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const errorHandler = require('./middlewares/errorHandler');
const { globalAdminAudit } = require('./middlewares/auditLogger');
const swaggerRoutes = require('./docs/swagger.routes');

// Milestone 1 route modules
const authRoutes = require('./modules/auth/auth.routes');
const { authRouter, adminRouter } = require('./modules/admin-users/admin-users.routes');
const usersRoutes = require('./modules/users/users.routes');
const addressesRoutes = require('./modules/addresses/addresses.routes');
const placesRoutes = require('./modules/places/places.routes');
const { publicRouter: contentRoutes } = require('./modules/store-settings/store-settings.routes');
const { adminRouter: storeSettingsAdminRoutes } = require('./modules/store-settings/store-settings.routes');
const {
  publicRouter: countryCodesRoutes,
  adminRouter: countryCodesAdminRoutes,
} = require('./modules/country-codes/country-codes.routes');
const {
  userUploadsRouter,
  adminUploadsRouter,
} = require('./modules/uploads/uploads.routes');

// Milestone 2 - catalog / search / cart / wishlist
const homeRoutes = require('./modules/home/home.routes');
const {
  publicRouter: categoriesRoutes,
  adminRouter: categoriesAdminRoutes,
} = require('./modules/categories/categories.routes');
const {
  publicRouter: productsRoutes,
  adminRouter: productsAdminRoutes,
} = require('./modules/products/products.routes');
const {
  publicRouter: brandsRoutes,
  adminRouter: brandsAdminRoutes,
} = require('./modules/brands/brands.routes');
const {
  publicRouter: bannersRoutes,
  adminRouter: bannersAdminRoutes,
} = require('./modules/banners/banners.routes');
const { adminRouter: inventoryAdminRoutes } = require('./modules/inventory/inventory.routes');
const adminOpsRoutes = require('./modules/admin-ops/admin-ops.routes');
const searchRoutes = require('./modules/search/search.routes');
const cartRoutes = require('./modules/cart/cart.routes');
const wishlistRoutes = require('./modules/wishlist/wishlist.routes');

// Milestone 3 - checkout / orders / payments / wallet / coupons
const checkoutRoutes = require('./modules/orders/checkout.routes');
const ordersRoutes = require('./modules/orders/orders.routes');
const paymentsRoutes = require('./modules/payments/payments.routes');
const walletRoutes = require('./modules/wallet/wallet.routes');
const couponsRoutes = require('./modules/coupons/coupons.routes');
const reviewsRoutes = require('./modules/reviews/reviews.routes');
const storesRoutes = require('./modules/stores/stores.routes');
const storeContextMiddleware = require('./middlewares/store-context');

const app = express();

app.set('trust proxy', true);

// API docs - mount before helmet (Swagger UI needs inline assets)
app.use('/api-docs', swaggerRoutes);

app.use(helmet());
app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    env: env.nodeEnv,
    s3: Boolean(env.aws.s3Bucket),
  });
});

const apiRouter = express.Router();

// Global audit & active dark-store context
apiRouter.use(storeContextMiddleware);
apiRouter.use(globalAdminAudit);

// §8.1 Auth (User App)
apiRouter.use('/auth', authRoutes);

// §8.2 Admin Auth + admin routes (RBAC-protected)
apiRouter.use('/admin/auth', authRouter);
apiRouter.use('/admin/uploads', adminUploadsRouter);
apiRouter.use('/admin/store-settings', storeSettingsAdminRoutes);
apiRouter.use('/admin/stores', storesRoutes.adminRouter);
apiRouter.use('/admin/country-codes', countryCodesAdminRoutes);
// §8.14 Admin catalog (before generic /admin)
apiRouter.use('/admin', categoriesAdminRoutes);
apiRouter.use('/admin', productsAdminRoutes);
apiRouter.use('/admin', brandsAdminRoutes);
apiRouter.use('/admin', bannersAdminRoutes);
apiRouter.use('/admin', inventoryAdminRoutes);
apiRouter.use('/admin', adminOpsRoutes);
apiRouter.use('/admin', adminRouter);

// §8.3 User Profile & Addresses
apiRouter.use('/users', usersRoutes);
/** Public Google Places search (no auth) - used by location picker before login */
apiRouter.use('/places', placesRoutes);
/** Public CMS content (privacy policy, etc.) */
apiRouter.use('/content', contentRoutes);
/** Public login country calling codes (admin-managed) */
apiRouter.use('/country-codes', countryCodesRoutes);
apiRouter.use('/addresses', addressesRoutes);

// §8.4–§8.6 Home / catalog / search / cart / wishlist
apiRouter.use('/home', homeRoutes);
apiRouter.use('/categories', categoriesRoutes);
apiRouter.use('/products', productsRoutes);
apiRouter.use('/brands', brandsRoutes);
apiRouter.use('/banners', bannersRoutes);
apiRouter.use('/search', searchRoutes);
apiRouter.use('/cart', cartRoutes);
apiRouter.use('/wishlist', wishlistRoutes);

// §8.7–§8.9 Checkout / orders / payments / wallet / coupons
apiRouter.use('/checkout', checkoutRoutes);
apiRouter.use('/orders', ordersRoutes);
apiRouter.use('/payments', paymentsRoutes);
apiRouter.use('/wallet', walletRoutes);
apiRouter.use('/coupons', couponsRoutes);
apiRouter.use('/reviews', reviewsRoutes);
apiRouter.use('/stores', storesRoutes.publicRouter);

// Uploads (S3) - user + admin mirrors
apiRouter.use('/uploads', userUploadsRouter);

app.use('/api/v1', apiRouter);

app.use(errorHandler);

module.exports = app;
