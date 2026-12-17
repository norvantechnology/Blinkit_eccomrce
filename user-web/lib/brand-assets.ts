/** Tapi Grocery brand assets hosted on S3 (`tapi-grocery`). */
const BRAND_BASE = 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/uploads/brand';

export const BRAND_ASSETS = {
  /** Header / footer wordmark (~149×91) */
  wordmark: `${BRAND_BASE}/tapi-grocery.png`,
  /** Wider wordmark */
  wordmarkMd: `${BRAND_BASE}/tapi-grocery-1.png`,
  /** Largest wordmark */
  wordmarkLg: `${BRAND_BASE}/tapi-grocery-2.png`,
  /** App / login square mark */
  appIcon: `${BRAND_BASE}/tapi-grocery-400x400.jpg`,
  appIconLg: `${BRAND_BASE}/tapi-grocery-800x800.jpg`,
  icon150: `${BRAND_BASE}/tapi-150x150.jpg`,
  favicon: `${BRAND_BASE}/favicon-150x150.jpg`,
  faviconLg: `${BRAND_BASE}/favicon-400x400.jpg`,
} as const;
