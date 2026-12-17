const prisma = require('../../config/database');
const env = require('../../config/env');
const { AppError } = require('../../utils/errors');

const KEY = 'useful_links_pages';

const DEFAULT_USEFUL_LINKS = [
  {
    slug: 'blog',
    label: 'Blog',
    column: 1,
    isActive: true,
    title: 'Tapi Grocery Blog',
    subtitle: 'Stories from our 8-minute delivery network, dark stores, and local makers.',
    body: 'Discover how our hyperlocal dark stores keep fresh fruits, dairy, snacks, and daily essentials ready for instant dispatch.\n\nRead engineering deep-dives, local brand spotlights, and seasonal grocery guides curated by our team.',
  },
  {
    slug: 'privacy',
    label: 'Privacy',
    column: 1,
    isActive: true,
    title: 'Privacy Policy',
    subtitle: 'How Tapi Grocery collects, protects, and uses your account and order information.',
    body: 'We collect only the information needed to deliver your orders accurately—such as your phone number or email for OTP login, saved delivery addresses, and order history.\n\nWe never sell your personal data to third parties. You can manage or delete your account anytime from Account → Privacy.',
  },
  {
    slug: 'terms',
    label: 'Terms',
    column: 1,
    isActive: true,
    title: 'Terms & Conditions',
    subtitle: 'Service terms for shopping on Tapi Grocery.',
    body: 'By placing an order on Tapi Grocery, you agree to provide accurate delivery details and comply with applicable local regulations.\n\nPrices, promotions, and product availability are subject to dark-store stock at the time of checkout.',
  },
  {
    slug: 'faqs',
    label: 'FAQs',
    column: 1,
    isActive: true,
    title: 'Frequently Asked Questions',
    subtitle: 'Quick answers about delivery times, payments, refunds, and order tracking.',
    body: 'How fast is delivery? Most orders are delivered within 8 to 15 minutes from your nearest dark store.\n\nHow do refunds work? Approved refunds are credited instantly to your Tapi Grocery Wallet or original payment method.',
  },
  {
    slug: 'security',
    label: 'Security',
    column: 1,
    isActive: true,
    title: 'Security & Trust',
    subtitle: 'Keeping your account, payments, and personal data safe.',
    body: 'All sessions use signed JWT authentication with device tracking and encrypted password/OTP hashing.\n\nIf you spot any suspicious activity on your account, contact our support team immediately.',
  },
  {
    slug: 'contact',
    label: 'Contact',
    column: 1,
    isActive: true,
    title: 'Contact Us',
    subtitle: 'Reach our customer care, dark-store operations, and partnership desks.',
    body: 'Customer Support: support@tapigrocery.com | +91 99999 99999 (24×7 order assistance).\n\nCorporate & Operations Office: Navrangpura, Ahmedabad, Gujarat 380009.',
  },
  {
    slug: 'partner',
    label: 'Partner',
    column: 2,
    isActive: true,
    title: 'Partner With Us',
    subtitle: 'Grow your D2C brand, local bakery, or FMCG catalog with 8-minute quick commerce.',
    body: 'List your products across our high-velocity dark stores and reach thousands of daily shoppers in minutes.\n\nOur onboarding team helps with catalog setup, barcode SKU mapping, and automated inventory replenishment.',
  },
  {
    slug: 'franchise',
    label: 'Franchise',
    column: 2,
    isActive: true,
    title: 'Dark Store Franchise',
    subtitle: 'Operate a Tapi Grocery neighborhood micro-fulfillment hub.',
    body: 'Own and manage a local 1,500–2,500 sq. ft. dark store backed by our demand forecasting, POS, and rider dispatch software.\n\nApply with your city, property details, and investment readiness to connect with our expansion team.',
  },
  {
    slug: 'seller',
    label: 'Seller',
    column: 2,
    isActive: true,
    title: 'Become a Seller',
    subtitle: 'Sell groceries, snacks, personal care, and daily essentials on Tapi Grocery.',
    body: 'Get direct access to our merchant dashboard to manage pricing, stock levels, deals, and fast payouts.\n\nZero middlemen—ship directly to our regional dark stores and scale across cities.',
  },
  {
    slug: 'warehouse',
    label: 'Warehouse',
    column: 2,
    isActive: true,
    title: 'Warehouse & Dark Stores',
    subtitle: 'Inside our hyperlocal micro-fulfillment network.',
    body: 'Each dark store is strategically placed within a 5–8 km radius of dense neighborhoods, enabling 8-minute doorstep delivery.\n\nTemperature-controlled zones keep dairy, fresh produce, and beverages at peak freshness.',
  },
  {
    slug: 'deliver',
    label: 'Deliver',
    column: 2,
    isActive: true,
    title: 'Deliver With Tapi Grocery',
    subtitle: 'Flexible earnings, weekly payouts, and short-distance neighborhood trips.',
    body: 'Join our delivery partner fleet with 2-wheeler EV or petrol bikes and deliver within compact local zones.\n\nEnjoy transparent per-order payouts, peak-hour incentives, and full rider support.',
  },
  {
    slug: 'resources',
    label: 'Resources',
    column: 2,
    isActive: true,
    title: 'Partner & Brand Resources',
    subtitle: 'Packaging guidelines, store SOPs, and seller playbooks.',
    body: 'Download standard operating checklists for cold-chain handling, SKU barcoding, and 2-minute order picking.\n\nUpdated regularly by our operations excellence team.',
  },
  {
    slug: 'recipes',
    label: 'Recipes',
    column: 3,
    isActive: true,
    title: 'Quick 10-Minute Recipes',
    subtitle: 'Cook delicious meals with fresh ingredients delivered in minutes.',
    body: 'From masala chai & crispy snacks to fresh fruit bowls and instant noodles, find simple recipes using everyday pantry items.\n\nMissing an ingredient? Order it right away and have it at your door before the pan heats up.',
  },
  {
    slug: 'bistro',
    label: 'Bistro',
    column: 3,
    isActive: true,
    title: 'Tapi Bistro',
    subtitle: 'Freshly brewed coffee, hot snacks, and ready-to-eat bites in minutes.',
    body: 'Craving an iced latte, samosa, or sandwich without waiting 45 minutes? Tapi Bistro prepares quick bites near you.\n\nPaired with your grocery cart so everything arrives together.',
  },
  {
    slug: 'district',
    label: 'District',
    column: 3,
    isActive: true,
    title: 'District & Local Experiences',
    subtitle: 'Curated neighborhood events, pop-ups, and city guides.',
    body: 'Explore weekend food festivals, local artisan markets, and exclusive community perks across Ahmedabad, Surat, Mumbai, and Bengaluru.',
  },
  {
    slug: 'tapi-support',
    label: 'Tapi Support',
    column: 3,
    isActive: true,
    title: 'Tapi Support Center',
    subtitle: 'Instant help with active orders, missing items, refunds, and account issues.',
    body: 'Visit Account → Orders and select any order to report a missing/damaged item or request a wallet refund.\n\nOur support specialists review tickets in real time from the Support desk.',
  },
  {
    slug: 'community',
    label: 'Community',
    column: 3,
    isActive: true,
    title: 'Tapi Community',
    subtitle: 'Local sustainability drives, plastic-free packaging, and neighborhood initiatives.',
    body: 'We partner with local farmers, EV fleet operators, and zero-waste recyclers to make ultra-fast delivery cleaner and greener.\n\nJoin our neighborhood eco-bag return program on your next order.',
  },
];

const requireStoreId = () => {
  if (!env.defaultStoreId) throw new AppError('DEFAULT_STORE_ID is not configured', 500);
  return env.defaultStoreId;
};

const readStoredLinks = async () => {
  const storeId = requireStoreId();
  const row = await prisma.storeSetting.findUnique({
    where: { storeId_key: { storeId, key: KEY } },
  });
  if (!row?.value) return DEFAULT_USEFUL_LINKS;
  try {
    const parsed = JSON.parse(row.value);
    return Array.isArray(parsed) && parsed.length ? parsed : DEFAULT_USEFUL_LINKS;
  } catch {
    return DEFAULT_USEFUL_LINKS;
  }
};

const getPublicLinks = async () => {
  const all = await readStoredLinks();
  return all.filter((l) => l.isActive !== false);
};

const getPublicPageBySlug = async (slug) => {
  const all = await readStoredLinks();
  const found = all.find((l) => l.slug === slug && l.isActive !== false);
  if (!found) throw new AppError('Page not found', 404);
  return found;
};

const adminGetAll = async () => {
  return readStoredLinks();
};

const adminSaveAll = async (links) => {
  if (!Array.isArray(links)) throw new AppError('links array is required', 400);
  const storeId = requireStoreId();
  const cleaned = links
    .filter((l) => l && l.label && l.slug)
    .map((l) => ({
      slug: String(l.slug)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, ''),
      label: String(l.label).trim(),
      column: [1, 2, 3].includes(Number(l.column)) ? Number(l.column) : 1,
      isActive: l.isActive !== false,
      title: String(l.title || l.label).trim(),
      subtitle: String(l.subtitle || '').trim(),
      body: String(l.body || '').trim(),
    }));

  await prisma.storeSetting.upsert({
    where: { storeId_key: { storeId, key: KEY } },
    update: { value: JSON.stringify(cleaned) },
    create: { storeId, key: KEY, value: JSON.stringify(cleaned) },
  });
  return cleaned;
};

module.exports = {
  getPublicLinks,
  getPublicPageBySlug,
  adminGetAll,
  adminSaveAll,
};

