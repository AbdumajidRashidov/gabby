import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  getShops,
  getShop,
  createShop,
  updateShop,
  deleteShop,
  CreateShopData,
} from '../api/shops';
import { Shop } from '../types';

// Fetch all shops
export function useShops() {
  return useQuery({
    queryKey: ['shops'],
    queryFn: async () => {
      const response = await getShops();
      return response.shops;
    },
  });
}

// Fetch single shop
export function useShop(id: string) {
  return useQuery({
    queryKey: ['shop', id],
    queryFn: async () => {
      const response = await getShop(id);
      return response.shop;
    },
    enabled: !!id,
  });
}

// Create shop mutation
export function useCreateShop() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateShopData) => createShop(data),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['shops'] });
      toast.success(`Shop created! API Key: ${response.shop.apiKey.substring(0, 16)}...`);
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Failed to create shop');
    },
  });
}

// Update shop mutation
export function useUpdateShop() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Shop> }) =>
      updateShop(id, updates),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['shops'] });
      queryClient.invalidateQueries({ queryKey: ['shop', variables.id] });
      toast.success('Shop updated successfully');
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Failed to update shop');
    },
  });
}

// Delete shop mutation
export function useDeleteShop() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteShop(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shops'] });
      toast.success('Shop deleted successfully');
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Failed to delete shop');
    },
  });
}
