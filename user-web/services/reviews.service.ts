import apiClient from '@/lib/api-client';

export interface OrderReview {
  id: string;
  orderId: string;
  orderNumber: string;
  userId: string;
  userName: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
}

export interface OrderReviewResponse {
  eligible: boolean;
  review: OrderReview | null;
}

export interface PrescriptionRecord {
  id: string;
  patientName: string;
  doctorName: string;
  notes: string;
  fileName: string;
  imageDataUrl: string | null;
  status: string;
  createdAt: string;
}

export const reviewsService = {
  async getOrderReview(orderId: string): Promise<OrderReviewResponse> {
    const { data } = await apiClient.get(`/reviews/order/${orderId}`);
    return data.data as OrderReviewResponse;
  },

  async submitOrderReview(
    orderId: string,
    payload: { rating: number; title?: string; comment?: string },
  ): Promise<OrderReviewResponse> {
    const { data } = await apiClient.post(`/reviews/order/${orderId}`, payload);
    return data.data as OrderReviewResponse;
  },

  async listPrescriptions(): Promise<PrescriptionRecord[]> {
    const { data } = await apiClient.get('/reviews/prescriptions');
    return (data.data?.prescriptions || []) as PrescriptionRecord[];
  },

  async addPrescription(payload: {
    patientName: string;
    doctorName?: string;
    notes?: string;
    fileName?: string;
    imageDataUrl?: string | null;
  }): Promise<PrescriptionRecord> {
    const { data } = await apiClient.post('/reviews/prescriptions', payload);
    return data.data.prescription as PrescriptionRecord;
  },

  async deletePrescription(id: string): Promise<PrescriptionRecord[]> {
    const { data } = await apiClient.delete(`/reviews/prescriptions/${id}`);
    return (data.data?.prescriptions || []) as PrescriptionRecord[];
  },
};
