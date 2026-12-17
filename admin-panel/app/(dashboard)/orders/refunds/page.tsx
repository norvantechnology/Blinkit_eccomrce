import { OrdersView } from '@/components/orders/OrdersView';

export default function OrderRefundsPage() {
  return (
    <OrdersView
      mode="refunds"
      title="Order Refunds"
      description="Manage cancelled/returned order refunds and instant wallet credits."
      permission="orders.refund"
    />
  );
}
