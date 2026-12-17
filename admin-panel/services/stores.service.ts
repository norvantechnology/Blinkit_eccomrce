import apiClient from '@/lib/api-client';

export interface AdminStoreRow {
  id: string;
  name: string;
  slug: string;
  address: string;
  lat: number | null;
  lng: number | null;
  contactPhone: string;
  contactEmail: string;
  deliveryRadiusKm: number;
  minOrderValue: number;
  isActive: boolean;
}

export const storesService = {
  async list(): Promise<AdminStoreRow[]> {
    const { data } = await apiClient.get('/admin/stores');
    return (data.data?.stores || []) as AdminStoreRow[];
  },

  async create(payload: {
    name: string;
    address: string;
    lat: number;
    lng: number;
    deliveryRadiusKm: number;
    minOrderValue: number;
    contactPhone?: string;
    contactEmail?: string;
  }): Promise<AdminStoreRow> {
    const { data } = await apiClient.post('/admin/stores', payload);
    return data.data.store as AdminStoreRow;
  },

  async update(
    id: string,
    payload: Partial<{
      name: string;
      address: string;
      lat: number;
      lng: number;
      deliveryRadiusKm: number;
      minOrderValue: number;
      contactPhone: string;
      isActive: boolean;
    }>,
  ): Promise<AdminStoreRow> {
    const { data } = await apiClient.patch(`/admin/stores/${id}`, payload);
    return data.data.store as AdminStoreRow;
  },
};

