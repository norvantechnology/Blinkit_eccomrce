import { OrdersView } from '@/components/orders/OrdersView';

export default function OrderCancellationsPage() {
  return (
    <OrdersView
      mode="cancellations"
      title="Cancellations"
      description="Review cancelled orders, cancellation reasons, and refund status."
      permission="orders.view"
    />
  );
}
