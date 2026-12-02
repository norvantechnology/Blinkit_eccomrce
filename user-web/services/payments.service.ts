import apiClient from '@/lib/api-client';
import type { PaymentMethod } from './orders.service';

export type Payment = {
  id: string;
  orderId: string;
  method: PaymentMethod;
  amount: number;
  status: 'pending' | 'success' | 'failed' | 'refunded';
  gatewayReference: string | null;
  paidAt: string | null;
};

export type PaymentInitiateResult = {
  payment: Payment;
  /** Local/stub gateway payload — auto-success in verify for COD/dev */
  clientSecret?: string | null;
  redirectUrl?: string | null;
};

function toNum(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function normalizePayment(raw: Record<string, unknown> | null | undefined): Payment {
  const r = raw || {};
  return {
    id: String(r.id || ''),
    orderId: String(r.orderId || ''),
    method: (r.method as PaymentMethod) || 'cod',
    amount: toNum(r.amount),
    status: (r.status as Payment['status']) || 'pending',
    gatewayReference: (r.gatewayReference as string) || null,
    paidAt: (r.paidAt as string) || null,
  };
}

export const paymentsService = {
  async initiate(orderId: string, method: PaymentMethod): Promise<PaymentInitiateResult> {
    const { data } = await apiClient.post('/payments/initiate', { orderId, method });
    const payload = (data.data || {}) as {
      payment?: Record<string, unknown>;
      clientSecret?: string | null;
      redirectUrl?: string | null;
    };
    return {
      payment: normalizePayment(payload.payment || (payload as Record<string, unknown>)),
      clientSecret: payload.clientSecret ?? null,
      redirectUrl: payload.redirectUrl ?? null,
    };
  },

  async verify(orderId: string, gatewayReference?: string): Promise<Payment> {
    const { data } = await apiClient.post('/payments/verify', {
      orderId,
      ...(gatewayReference ? { gatewayReference } : {}),
    });
    const payload = (data.data || {}) as Record<string, unknown>;
    const paymentRaw =
      (payload.payment as Record<string, unknown>) ||
      ((payload.order as Record<string, unknown>)?.payment as Record<string, unknown>) ||
      payload;
    return normalizePayment({
      ...paymentRaw,
      orderId: String(paymentRaw.orderId || orderId),
      status: (paymentRaw.status as Payment['status']) || 'success',
    });
  },
};
