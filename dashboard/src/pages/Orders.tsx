import { useOrders, useUpdateOrderStatus } from '@/hooks/useOrders';
import { useRealtimeOrders } from '@/hooks/useRealtimeOrders';
import { useAuth } from '@/contexts/AuthContext';
import { ShoppingBag, Wifi, WifiOff } from 'lucide-react';
import KanbanBoard from '@/components/KanbanBoard';
import { OrderStatus } from '@/types';
import { PageError, EmptyState } from '@/components/ui/ErrorState';
import { useTranslation } from '@/hooks/useTranslation';

export function Orders() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data: ordersData, isLoading, error, refetch } = useOrders();
  const updateStatus = useUpdateOrderStatus();
  const { isConnected } = useRealtimeOrders(user?.shopId);

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus, _previousStatus: OrderStatus) => {
    return new Promise<void>((resolve, reject) => {
      updateStatus.mutate(
        { id: orderId, status: newStatus },
        {
          onSuccess: () => resolve(),
          onError: (error) => reject(error),
        }
      );
    });
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
          <div className="h-96 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return <PageError error={error as Error} onRetry={() => refetch()} />;
  }

  const orders = ordersData?.orders || [];

  return (
    <div className="p-8 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('orders.title')}</h1>
          <p className="text-gray-600 mt-1">{orders.length} {t('orders.title').toLowerCase()}</p>
        </div>
        <div className="flex items-center gap-2">
          {isConnected ? (
            <>
              <Wifi className="w-5 h-5 text-green-500" />
              <span className="text-sm text-green-600 font-medium">{t('actions.refresh')}</span>
            </>
          ) : (
            <>
              <WifiOff className="w-5 h-5 text-gray-400" />
              <span className="text-sm text-gray-500">{t('actions.loading')}</span>
            </>
          )}
        </div>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="w-16 h-16 text-gray-400" />}
          title={t('orders.noOrders')}
          message={t('dashboard.noOrders')}
        />
      ) : (
        <KanbanBoard
          orders={orders}
          onStatusChange={handleStatusChange}
          isUpdating={updateStatus.isPending}
        />
      )}
    </div>
  );
}
