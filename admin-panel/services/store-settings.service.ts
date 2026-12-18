import apiClient from '@/lib/api-client';

export type PrivacyPolicyContent = {
  locale: string;
  title: string;
  markdown: string;
  excerpt: string;
};

export type FeeSettings = {
  deliveryFee: number;
  freeDeliveryAbove: number;
  handlingFee: number;
  smallCartFee: number;
  smallCartAbove: number;
  surgeMode: 'off' | 'auto' | 'on';
  surgeActiveNow: boolean;
  surgeFee: number;
  surgeAbove: number;
  orderThreshold: number;
};

export const storeSettingsService = {
  getPrivacyPolicy: async () => {
    const { data } = await apiClient.get('/admin/store-settings/privacy-policy');
    return data.data as { en: PrivacyPolicyContent; hi: PrivacyPolicyContent; gu?: PrivacyPolicyContent };
  },

  updatePrivacyPolicy: async (locale: 'en' | 'hi' | 'gu', markdown: string) => {
    const { data } = await apiClient.patch('/admin/store-settings/privacy-policy', {
      locale,
      markdown,
    });
    return data.data as PrivacyPolicyContent;
  },

  getFees: async () => {
    const { data } = await apiClient.get('/admin/store-settings/fees');
    return data.data as FeeSettings;
  },

  updateFees: async (payload: Partial<Omit<FeeSettings, 'surgeActiveNow'>>) => {
    const { data } = await apiClient.patch('/admin/store-settings/fees', payload);
    return data.data as FeeSettings;
  },

  getLanguages: async () => {
    const { data } = await apiClient.get('/admin/languages');
    return data.data.languages as Array<{
      code: string;
      name: string;
      nativeName: string;
      isDefault: boolean;
      isActive: boolean;
    }>;
  },

  saveLanguages: async (
    languages: Array<{
      code: string;
      name: string;
      nativeName: string;
      isDefault: boolean;
      isActive: boolean;
    }>,
  ) => {
    const { data } = await apiClient.put('/admin/languages', { languages });
    return data.data.languages;
  },

  listAuditLogs: async (params?: { entity?: string; page?: number; limit?: number }) => {
    const { data } = await apiClient.get('/admin/audit-logs', { params });
    return data.data as {
      logs: Array<{
        id: string;
        action: string;
        entity: string;
        entityId: string | null;
        ipAddress: string | null;
        meta: Record<string, unknown> | null;
        createdAt: string;
        adminUser: { id: string; name: string; email: string } | null;
      }>;
      pagination: { page: number; limit: number; total: number; totalPages: number };
    };
  },
};
