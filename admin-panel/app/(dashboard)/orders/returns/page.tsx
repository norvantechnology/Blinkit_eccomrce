import { OrdersView } from '@/components/orders/OrdersView';

export default function OrderReturnsPage() {
  return (
    <OrdersView
      mode="returns"
      title="Returns"
      description="Review customer return requests and returned orders."
      permission="orders.manage"
    />
  );
}
