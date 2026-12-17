import type { CartBill } from '@/services/cart.service';
import type { Order, OrderStatus, PaymentMethod } from '@/services/orders.service';

export const PAYMENT_METHODS: {
  id: PaymentMethod;
  label: string;
  hint: string;
  primary?: boolean;
  stub?: boolean;
}[] = [
  {
    id: 'cod',
    label: 'Cash on delivery',
    hint: 'Pay with cash or UPI at delivery',
    primary: true,
  },
  {
    id: 'upi',
    label: 'UPI',
    hint: 'GPay, PhonePe, Paytm (stub)',
    stub: true,
  },
  {
    id: 'card',
    label: 'Credit / Debit card',
    hint: 'Visa, Mastercard, RuPay (stub)',
    stub: true,
  },
  {
    id: 'wallet',
    label: 'Tapi Wallet',
    hint: 'Use wallet balance',
  },
];

/** Happy-path statuses shown on the order timeline */
export const ORDER_TIMELINE: OrderStatus[] = [
  'placed',
  'accepted',
  'picking',
  'packing',
  'rider_assigned',
  'out_for_delivery',
  'delivered',
];

export function statusLabel(status: OrderStatus): string {
  switch (status) {
    case 'placed':
      return 'Order placed';
    case 'accepted':
      return 'Store accepted';
    case 'picking':
      return 'Picking items';
    case 'packing':
      return 'Packing';
    case 'rider_assigned':
      return 'Rider assigned';
    case 'out_for_delivery':
      return 'Out for delivery';
    case 'delivered':
      return 'Delivered';
    case 'cancelled':
      return 'Cancelled';
    case 'returned':
      return 'Returned';
    default:
      return status;
  }
}

/** Blinkit-style list card title */
export function orderListTitle(order: Order): string {
  if (order.status === 'delivered') {
    if (order.deliveredAt && order.createdAt) {
      const mins = Math.round(
        (new Date(order.deliveredAt).getTime() - new Date(order.createdAt).getTime()) / 60000,
      );
      if (mins > 0 && mins < 120) return `Arrived in ${mins} minutes`;
    }
    return 'Order arrived';
  }
  if (order.status === 'cancelled') return 'Order cancelled';
  if (order.status === 'returned') return 'Order returned';
  if (order.status === 'out_for_delivery') return 'Out for delivery';
  if (order.status === 'rider_assigned') return 'Rider on the way';
  return statusLabel(order.status);
}

export function formatOrderDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMoney(amount: number): string {
  return `₹${Math.round(amount)}`;
}

export function canCancelOrder(status: OrderStatus): boolean {
  return status === 'placed' || status === 'accepted';
}

export function timelineStepState(
  step: OrderStatus,
  current: OrderStatus,
): 'done' | 'current' | 'upcoming' | 'cancelled' {
  if (current === 'cancelled' || current === 'returned') {
    const idx = ORDER_TIMELINE.indexOf(step);
    const curIdx = ORDER_TIMELINE.indexOf(
      current === 'cancelled' || current === 'returned' ? 'placed' : current,
    );
    // Mark only placed as done for cancelled early exits when history unknown
    if (step === 'placed') return 'done';
    if (idx <= curIdx) return 'done';
    return 'cancelled';
  }
  const stepIdx = ORDER_TIMELINE.indexOf(step);
  const curIdx = ORDER_TIMELINE.indexOf(current);
  if (stepIdx < 0 || curIdx < 0) return 'upcoming';
  if (stepIdx < curIdx) return 'done';
  if (stepIdx === curIdx) return 'current';
  return 'upcoming';
}

export function billRows(
  bill: CartBill,
  opts?: { walletApplied?: number; tip?: number; donation?: number },
) {
  const rows: { label: string; value: string; muted?: boolean; total?: boolean }[] = [
    { label: 'Item total', value: formatMoney(bill.itemTotal) },
    {
      label: 'Delivery fee',
      value: bill.deliveryFee ? formatMoney(bill.deliveryFee) : 'FREE',
      muted: !bill.deliveryFee,
    },
  ];
  if (bill.handlingFee) rows.push({ label: 'Handling charge', value: formatMoney(bill.handlingFee) });
  if (bill.platformFee) rows.push({ label: 'Platform fee', value: formatMoney(bill.platformFee) });
  if (bill.packagingFee) rows.push({ label: 'Packaging', value: formatMoney(bill.packagingFee) });
  if (bill.smallOrderFee) {
    rows.push({ label: 'Small cart charge', value: formatMoney(bill.smallOrderFee) });
  }
  if (bill.surgeCharge) {
    rows.push({ label: 'High demand surge charge', value: formatMoney(bill.surgeCharge) });
  }
  if (bill.taxAmount) rows.push({ label: 'Tax', value: formatMoney(bill.taxAmount) });
  if (opts?.tip && opts.tip > 0) {
    rows.push({ label: 'Delivery tip', value: formatMoney(opts.tip) });
  }
  if (opts?.donation && opts.donation > 0) {
    rows.push({ label: 'Feeding India donation', value: formatMoney(opts.donation) });
  }
  if (bill.discount) {
    rows.push({ label: 'Discount', value: `−${formatMoney(bill.discount)}`, muted: true });
  }
  if (opts?.walletApplied) {
    rows.push({
      label: 'Wallet',
      value: `−${formatMoney(opts.walletApplied)}`,
      muted: true,
    });
  }
  const payable = Math.max(
    0,
    bill.grandTotal + (opts?.tip || 0) + (opts?.donation || 0) - (opts?.walletApplied || 0),
  );
  rows.push({ label: 'Grand total', value: formatMoney(payable), total: true });
  return rows;
}

export function paymentMethodLabel(method: PaymentMethod | null | undefined): string {
  if (!method) return '—';
  return PAYMENT_METHODS.find((m) => m.id === method)?.label || method.toUpperCase();
}
