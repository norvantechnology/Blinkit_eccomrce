import apiClient from '@/lib/api-client';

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

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  subtotal: number;
  deliveryFee: number;
  discountAmount: number;
  totalAmount: number;
  cancelReason: string | null;
  createdAt: string;
  deliveredAt: string | null;
  cancelledAt: string | null;
  customer: { id: string; name: string | null; phone: string | null; email: string | null } | null;
  address: { label: string; fullAddress: string; landmark: string | null } | null;
  payment: {
    id: string;
    method: string;
    status: string;
    amount: number;
    gatewayReference: string | null;
  } | null;
  rider: { id: string; name: string; phone: string } | null;
  itemCount: number;
  issueCount: number;
}

export interface AdminOrderDetail extends AdminOrderRow {
  platformFee: number;
  handlingFee: number;
  smallOrderFee: number;
  surgeCharge: number;
  taxAmount: number;
  walletAmountUsed: number;
  deliveryInstructions: string | null;
  estimatedDeliveryAt: string | null;
  assignment: {
    assignedAt: string;
    acceptedAt: string | null;
    pickedUpAt: string | null;
    deliveredAt: string | null;
    status: string;
    rider: { id: string; name: string; phone: string; vehicleType?: string | null };
  } | null;
  coupon: { code: string; discountType: string; discountValue: number } | null;
  items: Array<{
    id: string;
    productNameSnapshot: string;
    quantity: number;
    unitPrice: number;
    discountAmount: number;
    totalPrice: number;
    imageUrlSnapshot: string | null;
    variant: { sku: string; weightOrSize: string } | null;
  }>;
  history: Array<{ id: string; status: OrderStatus; note: string | null; createdAt: string }>;
  issues: AdminOrderIssue[];
  review?: {
    id: string;
    rating: number;
    title: string;
    comment: string;
    createdAt: string;
  } | null;
}

export interface AdminOrderIssue {
  id: string;
  orderId: string;
  userId: string;
  type: string;
  description: string;
  status: string;
  resolvedAt: string | null;
  createdAt: string;
  order: { id: string; orderNumber: string; totalAmount: number; status: string } | null;
  user: { id: string; name: string | null; phone: string | null; email: string | null } | null;
}

export const ordersService = {
  list: async (params?: { status?: string; q?: string; page?: number; limit?: number }) => {
    const { data } = await apiClient.get('/admin/orders', { params });
    return data.data as {
      orders: AdminOrderRow[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    };
  },
  getById: async (id: string) => {
    const { data } = await apiClient.get(`/admin/orders/${id}`);
    return data.data.order as AdminOrderDetail;
  },
  updateStatus: async (id: string, payload: { status: OrderStatus; note?: string; cancelReason?: string }) => {
    const { data } = await apiClient.patch(`/admin/orders/${id}/status`, payload);
    return data.data.order as AdminOrderRow;
  },
  assignRider: async (id: string, riderId: string) => {
    const { data } = await apiClient.post(`/admin/orders/${id}/assign-rider`, { riderId });
    return data.data as { orderId: string; rider: { id: string; name: string; phone: string }; status: OrderStatus };
  },
  refund: async (id: string, payload?: { amount?: number; reason?: string }) => {
    const { data } = await apiClient.post(`/admin/orders/${id}/refund`, payload || {});
    return data.data as { orderId: string; refundedAmount: number; walletBalance: number };
  },
  listIssues: async (params?: { status?: string; type?: string }) => {
    const { data } = await apiClient.get('/admin/order-issues', { params });
    return data.data.issues as AdminOrderIssue[];
  },
  updateIssue: async (id: string, status: string) => {
    const { data } = await apiClient.patch(`/admin/order-issues/${id}`, { status });
    return data.data.issue as AdminOrderIssue;
  },
};
