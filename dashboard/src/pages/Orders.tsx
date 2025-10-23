import { useOrders, useUpdateOrderStatus } from '@/hooks/useOrders';
import { useRealtimeOrders } from '@/hooks/useRealtimeOrders';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/Card';
import { ShoppingBag, Wifi, WifiOff } from 'lucide-react';
import KanbanBoard from '@/components/KanbanBoard';
import { OrderStatus } from '@/types';

export function Orders() {
  const { user } = useAuth();
  const { data: ordersData, isLoading } = useOrders();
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
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  const orders = ordersData?.orders || [];

  return (
    <div className="p-8 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Orders</h1>
          <p className="text-gray-600 mt-1">{orders.length} orders (page {ordersData?.pagination.currentPage || 1})</p>
        </div>
        <div className="flex items-center gap-2">
          {isConnected ? (
            <>
              <Wifi className="w-5 h-5 text-green-500" />
              <span className="text-sm text-green-600 font-medium">Live updates active</span>
            </>
          ) : (
            <>
              <WifiOff className="w-5 h-5 text-gray-400" />
              <span className="text-sm text-gray-500">Connecting...</span>
            </>
          )}
        </div>
      </div>

      {orders.length === 0 ? (
        <Card>
          <div className="text-center py-12 text-gray-500">
            <ShoppingBag className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg">No orders yet</p>
            <p className="text-sm mt-2">Orders will appear here when customers place them</p>
          </div>
        </Card>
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
