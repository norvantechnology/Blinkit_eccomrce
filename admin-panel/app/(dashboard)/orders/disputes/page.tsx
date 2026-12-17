import { OrdersView } from '@/components/orders/OrdersView';

export default function OrderDisputesPage() {
  return (
    <OrdersView
      mode="disputes"
      title="Disputes & Issues"
      description="Investigate damaged/missing item issues and resolve customer disputes."
      permission="orders.manage"
    />
  );
}
