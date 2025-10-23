import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { socketService } from '../services/socket';
import { Order } from '../types';
import toast from 'react-hot-toast';

export function useRealtimeOrders(shopId?: string) {
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Connect to socket
    socketService.connect();
    setIsConnected(socketService.isConnected());

    // Join shop room if shopId is provided
    if (shopId) {
      socketService.joinShop(shopId);
    }

    // Handle new orders
    const handleOrderCreated = (order: Order) => {
      console.log('[Realtime] New order received:', order);

      // Show toast notification
      toast.success(`New order #${order.orderNumber} received!`, {
        duration: 5000,
        icon: '🔔',
      });

      // Update React Query cache
      queryClient.setQueryData(['orders'], (oldData: any) => {
        if (!oldData) return { orders: [order] };
        return {
          ...oldData,
          orders: [order, ...oldData.orders],
        };
      });

      // Invalidate to refetch with proper filters
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    };

    // Handle order updates
    const handleOrderUpdated = (order: Order) => {
      console.log('[Realtime] Order updated:', order);

      // Update React Query cache
      queryClient.setQueryData(['orders'], (oldData: any) => {
        if (!oldData) return { orders: [order] };
        return {
          ...oldData,
          orders: oldData.orders.map((o: Order) =>
            o._id === order._id ? order : o
          ),
        };
      });

      // Invalidate to refetch
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    };

    // Handle order cancellation
    const handleOrderCancelled = (order: Order) => {
      console.log('[Realtime] Order cancelled:', order);

      // Show toast notification
      toast.error(`Order #${order.orderNumber} has been cancelled`, {
        duration: 4000,
        icon: '❌',
      });

      // Update React Query cache
      queryClient.setQueryData(['orders'], (oldData: any) => {
        if (!oldData) return { orders: [] };
        return {
          ...oldData,
          orders: oldData.orders.map((o: Order) =>
            o._id === order._id ? { ...o, status: 'cancelled' as const } : o
          ),
        };
      });

      // Invalidate to refetch
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    };

    // Handle order modification
    const handleOrderModified = (order: Order) => {
      console.log('[Realtime] Order modified:', order);

      // Show toast notification
      toast.success(`Order #${order.orderNumber} has been modified`, {
        duration: 4000,
        icon: '✏️',
      });

      // Update React Query cache
      queryClient.setQueryData(['orders'], (oldData: any) => {
        if (!oldData) return { orders: [order] };
        return {
          ...oldData,
          orders: oldData.orders.map((o: Order) =>
            o._id === order._id ? order : o
          ),
        };
      });

      // Invalidate to refetch
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    };

    // Register event listeners
    socketService.on('order:created', handleOrderCreated);
    socketService.on('order:updated', handleOrderUpdated);
    socketService.on('order:cancelled', handleOrderCancelled);
    socketService.on('order:modified', handleOrderModified);

    // Cleanup
    return () => {
      socketService.off('order:created', handleOrderCreated);
      socketService.off('order:updated', handleOrderUpdated);
      socketService.off('order:cancelled', handleOrderCancelled);
      socketService.off('order:modified', handleOrderModified);
      if (shopId) {
        socketService.leaveShop(shopId);
      }
    };
  }, [shopId, queryClient]);

  return { isConnected };
}
