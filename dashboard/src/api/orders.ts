import apiClient from './client';
import { Order, OrderFilters, PaginatedOrdersResponse } from '@/types';

export async function getOrders(filters?: OrderFilters): Promise<PaginatedOrdersResponse> {
  const { data } = await apiClient.get('/api/orders', { params: filters });
  return {
    success: data.success,
    orders: data.orders || [],
    pagination: data.pagination || {
      currentPage: 1,
      totalPages: 1,
      totalCount: data.orders?.length || 0,
      limit: filters?.limit || 50,
      hasNextPage: false,
      hasPrevPage: false,
    },
  };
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
