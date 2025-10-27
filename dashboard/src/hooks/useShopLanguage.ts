import { useShops } from './useShops';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Hook to get the current shop's language setting
 * @returns language code ('en' or 'uz') or undefined if not loaded
 */
export function useShopLanguage(): string | undefined {
  const { user, isSuperAdmin } = useAuth();
  const { data: shops } = useShops();

  const currentShop = isSuperAdmin
    ? shops?.[0]
    : shops?.find((shop) => shop._id === user?.shopId);

  return currentShop?.settings?.language || 'en';
}
