import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getMenu, updateMenu } from '../api/menu';
import { MenuItem } from '../types';
import { useAuth } from '../contexts/AuthContext';

// Fetch menu
export function useMenu(shopId?: string) {
  const { user } = useAuth();
  const effectiveShopId = shopId || user?.shopId;

  return useQuery({
    queryKey: ['menu', effectiveShopId],
    queryFn: async () => {
      if (!effectiveShopId) {
        throw new Error('No shop ID available');
      }
      const response = await getMenu(effectiveShopId);
      return response.menu;
    },
    enabled: !!effectiveShopId,
  });
}

// Update menu mutation
export function useUpdateMenu() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: ({ shopId, menu }: { shopId?: string; menu: MenuItem[] }) => {
      const effectiveShopId = shopId || user?.shopId;
      if (!effectiveShopId) {
        throw new Error('No shop ID available');
      }
      return updateMenu(effectiveShopId, menu);
    },
    onSuccess: (_, variables) => {
      const shopId = variables.shopId || user?.shopId;
      queryClient.invalidateQueries({ queryKey: ['menu', shopId] });
      toast.success('Menu updated successfully');
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Failed to update menu');
    },
  });
}
