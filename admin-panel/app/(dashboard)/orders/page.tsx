import { OrdersView } from '@/components/orders/OrdersView';

export default function OrdersPage() {
  return (
    <OrdersView
      mode="all"
      title="All Orders"
      description="Track live Blinkit-style order queue, update fulfillment status, and process wallet refunds."
      permission="orders.view"
    />
  );
}
