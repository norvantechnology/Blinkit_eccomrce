import apiClient from '@/lib/api-client';

export type Wallet = {
  id: string | null;
  balance: number;
  currency: string;
};

export type WalletTransaction = {
  id: string;
  type: 'credit' | 'debit';
  amount: number;
  reason: string | null;
  referenceOrderId: string | null;
  createdAt: string;
};

function toNum(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export const walletService = {
  async get(): Promise<Wallet> {
    const { data } = await apiClient.get('/wallet');
    const raw = (data.data?.wallet || data.data || {}) as {
      id?: string;
      balance?: number | string;
      currency?: string;
    };
    return {
      id: raw.id ?? null,
      balance: toNum(raw.balance),
      currency: raw.currency || 'INR',
    };
  },

  async transactions(): Promise<WalletTransaction[]> {
    const { data } = await apiClient.get('/wallet/transactions');
    const rows = (data.data?.transactions || data.data || []) as {
      id: string;
      type: 'credit' | 'debit';
      amount: number | string;
      reason?: string | null;
      referenceOrderId?: string | null;
      createdAt: string;
    }[];
    return rows.map((row) => ({
      id: row.id,
      type: row.type,
      amount: toNum(row.amount),
      reason: row.reason ?? null,
      referenceOrderId: row.referenceOrderId ?? null,
      createdAt: row.createdAt,
    }));
  },

  async redeemGiftCard(code: string): Promise<{ code: string; credited: number; wallet: Wallet }> {
    const { data } = await apiClient.post('/wallet/redeem-gift', { code });
    return data.data as { code: string; credited: number; wallet: Wallet };
  },

  async topup(amount: number, note?: string): Promise<{ credited: number; wallet: Wallet }> {
    const { data } = await apiClient.post('/wallet/topup', { amount, note });
    return data.data as { credited: number; wallet: Wallet };
  },
};
