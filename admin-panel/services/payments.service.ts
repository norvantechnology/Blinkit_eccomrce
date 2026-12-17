import apiClient from '@/lib/api-client';

export interface AdminPaymentRow {
  id: string;
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  customer: { name: string | null; phone: string | null; email: string | null } | null;
  method: string;
  gatewayReference: string | null;
  amount: number;
  status: 'pending' | 'success' | 'failed' | 'refunded';
  paidAt: string | null;
  createdAt: string;
}

export interface AdminWalletRow {
  id: string;
  userId: string;
  balance: number;
  transactionCount: number;
  user: { id: string; name: string | null; phone: string | null; email: string | null } | null;
  updatedAt: string;
}

export interface AdminWalletTx {
  id: string;
  type: 'credit' | 'debit';
  amount: number;
  reason: string;
  createdAt: string;
  customer: { id: string; name: string | null; phone: string | null } | null;
}

export const paymentsService = {
  list: async (params?: { status?: string; method?: string }) => {
    const { data } = await apiClient.get('/admin/payments', { params });
    return data.data.payments as AdminPaymentRow[];
  },
  wallets: async () => {
    const { data } = await apiClient.get('/admin/wallets');
    return data.data as { wallets: AdminWalletRow[]; transactions: AdminWalletTx[] };
  },
  adjustWallet: async (userId: string, payload: { type: 'credit' | 'debit'; amount: number; reason: string }) => {
    const { data } = await apiClient.post(`/admin/wallets/${userId}/adjust`, payload);
    return data.data as { userId: string; balance: number };
  },
};
