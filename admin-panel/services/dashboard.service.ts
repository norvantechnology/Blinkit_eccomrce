import apiClient from '@/lib/api-client';

export interface DashboardResponse {
  metrics: {
    totalCustomers: number;
    totalProducts: number;
    activeProducts: number;
    ordersTotal: number;
    ordersToday: number;
    pendingOrders: number;
    cancelledOrders: number;
    revenueTotal: number;
    revenueToday: number;
    avgOrderValue: number;
  };
  lowStock: Array<{
    id: string;
    variantId: string;
    sku: string;
    weightOrSize: string;
    quantityAvailable: number;
    lowStockThreshold: number;
    product: { id: string; name: string; slug: string } | null;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    totalAmount: number;
    itemCount: number;
    customerName: string;
    paymentMethod: string;
    paymentStatus: string;
    createdAt: string;
  }>;
}

export const dashboardService = {
  getOverview: async () => {
    const { data } = await apiClient.get('/admin/dashboard');
    return data.data as DashboardResponse;
  },
};
