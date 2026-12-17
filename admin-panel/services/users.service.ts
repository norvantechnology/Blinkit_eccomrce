import apiClient from '@/lib/api-client';

export interface AdminCustomerRow {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  authProvider: string;
  languagePref: string;
  isActive: boolean;
  createdAt: string;
  walletBalance: number;
  _count: { orders: number; addresses: number };
}

export interface AdminRiderRow {
  id: string;
  storeId: string;
  name: string;
  phone: string;
  vehicleType: string | null;
  status: 'available' | 'busy' | 'offline';
  isActive: boolean;
  createdAt: string;
  store?: { id: string; name: string } | null;
  _count?: { assignments: number };
}

export interface AdminStaffRow {
  id: string;
  name: string;
  email: string;
  storeId: string | null;
  isActive: boolean;
  createdAt: string;
  role: { id: string; name: string; description: string | null };
  store: { id: string; name: string } | null;
}

export interface AdminRoleRow {
  id: string;
  name: string;
  description: string | null;
  adminCount: number;
  permissionKeys: string[];
}

export interface AdminPermissionRow {
  id: string;
  key: string;
  description: string | null;
}

export const usersService = {
  async listCustomers(params?: { search?: string; page?: number; limit?: number }) {
    const { data } = await apiClient.get('/admin/customers', { params });
    return data.data as {
      customers: AdminCustomerRow[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    };
  },

  async toggleCustomerStatus(id: string, isActive: boolean) {
    const { data } = await apiClient.patch(`/admin/customers/${id}/status`, { isActive });
    return data.data.customer;
  },

  async listRiders() {
    const { data } = await apiClient.get('/admin/riders');
    return data.data.riders as AdminRiderRow[];
  },

  async createRider(payload: { name: string; phone: string; vehicleType?: string; status?: 'available' | 'busy' | 'offline' }) {
    const { data } = await apiClient.post('/admin/riders', payload);
    return data.data.rider as AdminRiderRow;
  },

  async updateRider(id: string, payload: Partial<{ status: 'available' | 'busy' | 'offline'; isActive: boolean; vehicleType: string }>) {
    const { data } = await apiClient.patch(`/admin/riders/${id}`, payload);
    return data.data.rider as AdminRiderRow;
  },

  async listStaff(role?: string) {
    const { data } = await apiClient.get('/admin/staff', { params: role ? { role } : undefined });
    return data.data.staff as AdminStaffRow[];
  },

  async createStaff(payload: { name: string; email: string; password: string; roleId: string }) {
    const { data } = await apiClient.post('/admin/staff', payload);
    return data.data.staff as AdminStaffRow;
  },

  async toggleStaffStatus(id: string, isActive: boolean) {
    const { data } = await apiClient.patch(`/admin/staff/${id}/status`, { isActive });
    return data.data.staff;
  },

  async listRolesAndPermissions() {
    const { data } = await apiClient.get('/admin/roles');
    return data.data as { roles: AdminRoleRow[]; permissions: AdminPermissionRow[] };
  },

  async updateRolePermissions(roleId: string, permissionKeys: string[]) {
    const { data } = await apiClient.put(`/admin/roles/${roleId}/permissions`, { permissionKeys });
    return data.data as { roles: AdminRoleRow[]; permissions: AdminPermissionRow[] };
  },
};
