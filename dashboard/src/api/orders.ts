import apiClient from './client';
import { Order } from '@/types';

export async function getOrders(filters?: {
  shopId?: string;
  status?: string;
  date?: string;
}): Promise<Order[]> {
  const { data } = await apiClient.get('/api/orders', { params: filters });
  return data.orders || [];
}

export async function getOrder(id: string): Promise<Order> {
  const { data } = await apiClient.get(`/api/orders/${id}`);
  return data.order;
}

export async function updateOrderStatus(
  id: string,
  status: string
): Promise<Order> {
  const { data } = await apiClient.patch(`/api/orders/${id}`, { status });
  return data.order;
}

export async function cancelOrder(
  id: string,
  reason: string
): Promise<Order> {
  const { data} = await apiClient.post(`/api/orders/${id}/cancel`, { reason });
  return data.order;
}
