import apiClient from '@/lib/api-client';
import type { CartBill } from './cart.service';

export type PaymentMethod = 'cod' | 'upi' | 'card' | 'wallet' | 'netbanking' | 'gift_card';

export type OrderStatus =
  | 'placed'
  | 'accepted'
  | 'picking'
  | 'packing'
  | 'rider_assigned'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export type OrderItem = {
  id: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  imageUrl: string | null;
  weightOrSize: string | null;
  variantId: string | null;
};

export type OrderAddress = {
  id: string;
  label: string;
  fullAddress: string;
  landmark: string | null;
};

export type OrderHistoryEntry = {
  status: OrderStatus;
  note: string | null;
  createdAt: string;
};

export type Order = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  items: OrderItem[];
  bill: CartBill;
  walletAmountUsed: number;
  totalAmount: number;
  paymentMethod: PaymentMethod | null;
  paymentStatus: string | null;
  deliveryInstructions: string | null;
  address: OrderAddress | null;
  estimatedDeliveryAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  history: OrderHistoryEntry[];
};

export type OrderTrack = {
  orderId: string;
  status: OrderStatus;
  estimatedDeliveryAt: string | null;
  etaMinutes: number | null;
  rider: {
    name: string;
    phone: string | null;
    lat: number | null;
    lng: number | null;
  } | null;
  deliveryLat: number | null;
  deliveryLng: number | null;
};

export type PlaceOrderInput = {
  addressId: string;
  paymentMethod: PaymentMethod;
  couponCode?: string;
  walletAmount?: number;
  deliveryInstructions?: string;
};

function toNum(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeItem(raw: Record<string, unknown>): OrderItem {
  const product = (raw.product as Record<string, unknown>) || {};
  const variant = (raw.variant as Record<string, unknown>) || {};
  return {
    id: String(raw.id || ''),
    productName: String(
      raw.productNameSnapshot || raw.productName || raw.name || product.name || 'Item',
    ),
    quantity: toNum(raw.quantity, 1),
    unitPrice: toNum(raw.unitPrice ?? variant.sellingPrice),
    totalPrice: toNum(raw.totalPrice ?? raw.lineTotal),
    imageUrl:
      (raw.imageUrlSnapshot as string) ||
      (raw.imageUrl as string) ||
      (product.imageUrl as string) ||
      null,
    weightOrSize: (raw.weightOrSize as string) || (variant.weightOrSize as string) || null,
    variantId: (raw.variantId as string) || (variant.id as string) || null,
  };
}

function billFromOrder(raw: Record<string, unknown>): CartBill {
  const walletUsed = toNum(raw.walletAmountUsed);
  const payable = toNum(raw.totalAmount ?? raw.total ?? raw.grandTotal);
  // totalAmount is post-wallet; billRows expects pre-wallet grandTotal.
  return {
    itemTotal: toNum(raw.subtotal ?? raw.itemTotal),
    deliveryFee: toNum(raw.deliveryFee),
    packagingFee: toNum(raw.packagingFee),
    platformFee: toNum(raw.platformFee),
    handlingFee: toNum(raw.handlingFee),
    smallOrderFee: toNum(raw.smallOrderFee),
    surgeCharge: toNum(raw.surgeCharge),
    taxAmount: toNum(raw.taxAmount ?? raw.tax),
    discount: toNum(raw.discountAmount ?? raw.discount),
    grandTotal: walletUsed > 0 ? payable + walletUsed : payable,
    freeDeliveryAbove: toNum(raw.freeDeliveryAbove, 199),
    currency: String(raw.currency || 'INR'),
  };
}

function normalizeAddress(raw: unknown): OrderAddress | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Record<string, unknown>;
  return {
    id: String(a.id || ''),
    label: String(a.label || 'other'),
    fullAddress: String(a.fullAddress || ''),
    landmark: (a.landmark as string) || null,
  };
}

function normalizeHistory(raw: unknown): OrderHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((h) => {
    const row = h as Record<string, unknown>;
    return {
      status: (row.status as OrderStatus) || 'placed',
      note: (row.note as string) || null,
      createdAt: String(row.createdAt || ''),
    };
  });
}

function normalizeOrder(raw: Record<string, unknown> | null | undefined): Order {
  const r = raw || {};
  const payment = (r.payment as Record<string, unknown>) || {};
  const itemsRaw = (r.items || []) as Record<string, unknown>[];
  return {
    id: String(r.id || ''),
    orderNumber: String(r.orderNumber || r.id || ''),
    status: (r.status as OrderStatus) || 'placed',
    items: itemsRaw.map(normalizeItem),
    bill: billFromOrder(r),
    walletAmountUsed: toNum(r.walletAmountUsed),
    totalAmount: toNum(r.totalAmount ?? r.total),
    paymentMethod:
      (r.paymentMethod as PaymentMethod) ||
      (payment.method as PaymentMethod) ||
      null,
    paymentStatus: (r.paymentStatus as string) || (payment.status as string) || null,
    deliveryInstructions: (r.deliveryInstructions as string) || null,
    address: normalizeAddress(r.address),
    estimatedDeliveryAt: (r.estimatedDeliveryAt as string) || null,
    deliveredAt: (r.deliveredAt as string) || null,
    cancelledAt: (r.cancelledAt as string) || null,
    cancelReason: (r.cancelReason as string) || null,
    createdAt: String(r.createdAt || new Date().toISOString()),
    history: normalizeHistory(r.history || r.statusHistory),
  };
}

function unwrapOrder(data: unknown): Record<string, unknown> {
  const d = data as { order?: Record<string, unknown> } & Record<string, unknown>;
  return (d?.order || d) as Record<string, unknown>;
}

function unwrapOrders(data: unknown): Record<string, unknown>[] {
  const d = data as { orders?: Record<string, unknown>[] };
  if (Array.isArray(d?.orders)) return d.orders;
  if (Array.isArray(data)) return data as Record<string, unknown>[];
  return [];
}

export const ordersService = {
  async list(): Promise<Order[]> {
    const { data } = await apiClient.get('/orders');
    return unwrapOrders(data.data).map(normalizeOrder);
  },

  async get(id: string): Promise<Order> {
    const { data } = await apiClient.get(`/orders/${id}`);
    return normalizeOrder(unwrapOrder(data.data));
  },

  async track(id: string): Promise<OrderTrack> {
    const { data } = await apiClient.get(`/orders/${id}/track`);
    const payload = (data.data || {}) as Record<string, unknown>;
    const tracking = (payload.tracking || payload.track || payload) as Record<string, unknown>;
    const order = (payload.order || {}) as Record<string, unknown>;
    const riderRaw =
      (tracking.rider as Record<string, unknown>) ||
      (order.rider as Record<string, unknown>) ||
      null;
    const loc = (tracking.deliveryLocation || tracking.location || {}) as Record<string, unknown>;
    return {
      orderId: String(order.id || tracking.orderId || id),
      status: (tracking.status as OrderStatus) || (order.status as OrderStatus) || 'placed',
      estimatedDeliveryAt:
        (tracking.estimatedDeliveryAt as string) ||
        (order.estimatedDeliveryAt as string) ||
        null,
      etaMinutes: (() => {
        if (tracking.etaMinutes != null || tracking.eta != null) {
          return toNum(tracking.etaMinutes ?? tracking.eta);
        }
        const etaIso =
          (tracking.estimatedDeliveryAt as string) ||
          (order.estimatedDeliveryAt as string) ||
          null;
        if (!etaIso) return null;
        const mins = Math.round((new Date(etaIso).getTime() - Date.now()) / 60000);
        return Number.isFinite(mins) && mins > 0 ? mins : null;
      })(),
      rider: riderRaw
        ? {
            name: String(riderRaw.name || 'Rider'),
            phone: (riderRaw.phone as string) || null,
            lat: riderRaw.lat == null ? null : toNum(riderRaw.lat),
            lng: riderRaw.lng == null ? null : toNum(riderRaw.lng),
          }
        : null,
      deliveryLat: loc.lat == null ? null : toNum(loc.lat),
      deliveryLng: loc.lng == null ? null : toNum(loc.lng),
    };
  },

  async place(input: PlaceOrderInput): Promise<Order> {
    const { data } = await apiClient.post('/orders', input);
    return normalizeOrder(unwrapOrder(data.data));
  },

  async cancel(id: string, reason?: string): Promise<Order> {
    const { data } = await apiClient.post(`/orders/${id}/cancel`, {
      ...(reason ? { reason } : {}),
    });
    return normalizeOrder(unwrapOrder(data.data));
  },

  async reorder(id: string): Promise<{ cartId?: string } | Order> {
    const { data } = await apiClient.post(`/orders/${id}/reorder`);
    return (data.data || {}) as { cartId?: string };
  },

  async reportIssue(
    id: string,
    payload: { type: 'missing' | 'damaged' | 'other'; description: string; itemId?: string | null },
  ): Promise<{
    id: string;
    status: string;
    type: string;
    description: string;
    messages?: Array<{ id: string; senderType: string; message: string; createdAt: string }>;
  }> {
    const { data } = await apiClient.post(`/orders/${id}/report-issue`, payload);
    return (data.data?.issue || data.data) as {
      id: string;
      status: string;
      type: string;
      description: string;
      messages?: Array<{ id: string; senderType: string; message: string; createdAt: string }>;
    };
  },

  async listIssues(id: string): Promise<
    Array<{
      id: string;
      status: string;
      type: string;
      description: string;
      messages?: Array<{ id: string; senderType: string; message: string; createdAt: string }>;
    }>
  > {
    const { data } = await apiClient.get(`/orders/${id}/issues`);
    return (data.data?.issues || []) as Array<{
      id: string;
      status: string;
      type: string;
      description: string;
      messages?: Array<{ id: string; senderType: string; message: string; createdAt: string }>;
    }>;
  },

  async sendIssueMessage(
    orderId: string,
    issueId: string,
    message: string,
  ): Promise<{ id: string; senderType: string; message: string; createdAt: string }> {
    const { data } = await apiClient.post(`/orders/${orderId}/issues/${issueId}/messages`, {
      message,
    });
    return (data.data?.message || data.data) as {
      id: string;
      senderType: string;
      message: string;
      createdAt: string;
    };
  },
};
