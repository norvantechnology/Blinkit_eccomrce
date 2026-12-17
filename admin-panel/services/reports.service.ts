import apiClient from '@/lib/api-client';

export interface AdminReportsData {
  sales: {
    totalOrders: number;
    grossRevenue: number;
    discountTotal: number;
    taxTotal: number;
    deliveryFeeTotal: number;
    netRevenue: number;
    avgOrderValue: number;
  };
  statusBreakdown: Record<string, number>;
  paymentBreakdown: Array<{ method: string; status: string; count: number; amount: number }>;
  dailySeries: Array<{ date: string; orders: number; revenue: number }>;
  retention: {
    totalCustomers: number;
    orderingCustomers: number;
    repeatCustomers: number;
    repeatRatePercent: number;
  };
  topProducts: Array<{ name: string; unitsSold: number; revenue: number }>;
  inventoryHealth: {
    totalSkus: number;
    inStock: number;
    lowStock: number;
    outOfStock: number;
  };
  categoryDistribution: Array<{ id: string; name: string; productCount: number }>;
}

export const reportsService = {
  get: async (range: '7d' | '30d' | 'all' = 'all') => {
    const { data } = await apiClient.get('/admin/reports', { params: { range } });
    return data.data as AdminReportsData;
  },
};
