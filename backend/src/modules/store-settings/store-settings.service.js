const fs = require('fs');
const path = require('path');
const repo = require('./store-settings.repository');

const KEY_EN = 'account_privacy_policy_md_en';
const KEY_HI = 'account_privacy_policy_md_hi';
const KEY_GU = 'account_privacy_policy_md_gu';

const defaultMarkdown = () => {
  const file = path.join(__dirname, '../../../content/account-privacy-policy.default.md');
  try {
    return fs.readFileSync(file, 'utf8').trim();
  } catch {
    return 'We are committed to protecting your privacy and personal information.';
  }
};

const localeKey = (locale) => {
  if (locale === 'hi') return KEY_HI;
  if (locale === 'gu') return KEY_GU;
  return KEY_EN;
};

const getPrivacyPolicy = async (locale = 'en') => {
  const normalized = locale === 'hi' || locale === 'gu' ? locale : 'en';
  const key = localeKey(normalized);
  let markdown = await repo.getSetting(key);
  if (!markdown && normalized !== 'en') {
    markdown = await repo.getSetting(KEY_EN);
  }
  if (!markdown) {
    markdown = defaultMarkdown();
  }
  const excerpt = markdown.split(/\n\n+/)[0]?.replace(/\*\*/g, '') || markdown.slice(0, 320);
  const title =
    normalized === 'hi'
      ? 'खाता गोपनीयता और नीति'
      : normalized === 'gu'
        ? 'એકાઉન્ટ ગોપનીયતા અને નીતિ'
        : 'Account privacy and policy';
  return {
    locale: normalized,
    title,
    markdown,
    excerpt,
  };
};

const updatePrivacyPolicy = async ({ locale = 'en', markdown }) => {
  const key = localeKey(locale);
  await repo.setSetting(key, markdown.trim());
  return getPrivacyPolicy(locale);
};

const redis = require('../../config/redis');
const { feesFromSettings } = require('../cart/cart.service');

const getAdminPrivacyPolicy = async () => ({
  en: await getPrivacyPolicy('en'),
  hi: await getPrivacyPolicy('hi'),
  gu: await getPrivacyPolicy('gu'),
});

const FEE_SETTING_KEYS = {
  deliveryFee: 'delivery_fee',
  freeDeliveryAbove: 'free_delivery_above',
  handlingFee: 'handling_fee',
  smallCartFee: 'small_cart_fee',
  smallCartAbove: 'small_cart_above',
  surgeMode: 'high_demand_surge_mode',
  surgeFee: 'high_demand_surge_fee',
  surgeAbove: 'high_demand_surge_above',
  orderThreshold: 'high_demand_order_threshold',
};

const getFeeSettings = async () => {
  const sid = await repo.resolveStoreId();
  if (!sid) return null;
  const fees = await feesFromSettings(sid);
  const mode = (await repo.getSetting(FEE_SETTING_KEYS.surgeMode)) || 'auto';
  const orderThreshold = Number((await repo.getSetting(FEE_SETTING_KEYS.orderThreshold)) || 5);
  return {
    deliveryFee: fees.deliveryFee,
    freeDeliveryAbove: fees.freeDeliveryAbove,
    handlingFee: fees.handlingFee,
    smallCartFee: fees.smallCartFee,
    smallCartAbove: fees.smallCartAbove,
    surgeMode: ['off', 'auto', 'on'].includes(mode) ? mode : 'auto',
    surgeActiveNow: fees.surgeActive,
    surgeFee: fees.surgeFee,
    surgeAbove: fees.surgeAbove,
    orderThreshold,
  };
};

const updateFeeSettings = async (patch) => {
  const pairs = [
    [FEE_SETTING_KEYS.deliveryFee, patch.deliveryFee],
    [FEE_SETTING_KEYS.freeDeliveryAbove, patch.freeDeliveryAbove],
    [FEE_SETTING_KEYS.handlingFee, patch.handlingFee],
    [FEE_SETTING_KEYS.smallCartFee, patch.smallCartFee],
    [FEE_SETTING_KEYS.smallCartAbove, patch.smallCartAbove],
    [FEE_SETTING_KEYS.surgeMode, patch.surgeMode],
    [FEE_SETTING_KEYS.surgeFee, patch.surgeFee],
    [FEE_SETTING_KEYS.surgeAbove, patch.surgeAbove],
    [FEE_SETTING_KEYS.orderThreshold, patch.orderThreshold],
  ];
  for (const [key, val] of pairs) {
    if (val !== undefined) await repo.setSetting(key, String(val));
  }
  try {
    const keys = await redis.keys('cart:*');
    if (keys.length) await redis.del(...keys);
  } catch (_) { /* ignore */ }
  return getFeeSettings();
};

module.exports = {
  getPrivacyPolicy,
  updatePrivacyPolicy,
  getAdminPrivacyPolicy,
  getFeeSettings,
  updateFeeSettings,
};
