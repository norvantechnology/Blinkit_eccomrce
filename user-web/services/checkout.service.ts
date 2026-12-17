import apiClient from '@/lib/api-client';
import type { CartBill } from './cart.service';

export type CheckoutSummaryInput = {
  addressId?: string;
  couponCode?: string;
  walletAmount?: number;
};

export type CheckoutCoupon = {
  code: string;
  description: string | null;
  discountType: 'flat' | 'percent';
  discountValue: number;
  maxDiscount: number | null;
  minOrderValue: number | null;
};

export type CheckoutSummary = {
  bill: CartBill;
  itemCount: number;
  couponCode: string | null;
  couponDiscount: number;
  walletApplied: number;
  payableTotal: number;
  currency: string;
};

function toNum(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeSummary(raw: Record<string, unknown> | null | undefined): CheckoutSummary {
  const r = raw || {};
  const summary = (r.bill || r.summary || r) as Record<string, unknown>;
  const walletApplied = toNum(summary.walletAmountUsed ?? r.walletAmount ?? r.walletApplied);
  const payable = toNum(summary.total ?? summary.totalAmount ?? summary.grandTotal ?? r.payableTotal);
  // Backend `bill.total` is post-wallet; billRows expects pre-wallet grandTotal.
  const preWalletTotal = walletApplied > 0 ? payable + walletApplied : payable;
  const couponDiscount = toNum(summary.discountAmount ?? summary.discount ?? r.couponDiscount);
  const couponObj = (r.coupon as { code?: string } | null) || null;

  const bill: CartBill = {
    itemTotal: toNum(summary.subtotal ?? summary.itemTotal),
    deliveryFee: toNum(summary.deliveryFee),
    deliveryFeeBase: toNum(summary.deliveryFeeBase, 35),
    packagingFee: toNum(summary.packagingFee),
    platformFee: toNum(summary.platformFee),
    handlingFee: toNum(summary.handlingFee),
    smallOrderFee: toNum(summary.smallOrderFee),
    smallCartAbove: toNum(summary.smallCartAbove, 99),
    surgeCharge: toNum(summary.surgeCharge),
    surgeFreeAbove: toNum(summary.surgeFreeAbove, 499),
    isHighDemandSurge: Boolean(summary.isHighDemandSurge),
    taxAmount: toNum(summary.taxAmount ?? summary.tax),
    discount: couponDiscount,
    grandTotal: preWalletTotal,
    freeDeliveryAbove: toNum(summary.freeDeliveryAbove, 149),
    currency: String(summary.currency || 'INR'),
  };

  return {
    bill,
    itemCount: toNum(summary.itemCount ?? r.itemCount),
    couponCode: (r.couponCode as string) || couponObj?.code || null,
    couponDiscount,
    walletApplied,
    payableTotal: payable,
    currency: bill.currency,
  };
}

export const checkoutService = {
  async summary(input: CheckoutSummaryInput = {}): Promise<CheckoutSummary> {
    const { data } = await apiClient.post('/checkout/summary', input);
    return normalizeSummary((data.data || {}) as Record<string, unknown>);
  },

  async availableCoupons(): Promise<CheckoutCoupon[]> {
    const { data } = await apiClient.get('/coupons/available');
    const rows = (data.data?.coupons || data.data || []) as {
      code: string;
      description?: string | null;
      discountType: 'flat' | 'percent';
      discountValue: number | string;
      maxDiscount?: number | string | null;
      minOrderValue?: number | string | null;
    }[];
    return rows.map((c) => ({
      code: c.code,
      description: c.description ?? null,
      discountType: c.discountType,
      discountValue: toNum(c.discountValue),
      maxDiscount: c.maxDiscount == null ? null : toNum(c.maxDiscount),
      minOrderValue: c.minOrderValue == null ? null : toNum(c.minOrderValue),
    }));
  },
};
