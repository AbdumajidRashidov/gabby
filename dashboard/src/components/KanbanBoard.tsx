import React from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Order, OrderStatus } from '../types';
import KanbanColumn from './KanbanColumn';
import OrderCard from './OrderCard';

interface KanbanBoardProps {
  orders: Order[];
  onStatusChange: (orderId: string, newStatus: OrderStatus, previousStatus: OrderStatus) => Promise<void>;
  isUpdating?: boolean;
}

const COLUMNS: { id: OrderStatus; title: string; color: string }[] = [
  { id: 'pending', title: 'Pending', color: 'bg-yellow-50 border-yellow-200' },
  { id: 'confirmed', title: 'Confirmed', color: 'bg-blue-50 border-blue-200' },
  { id: 'preparing', title: 'Preparing', color: 'bg-purple-50 border-purple-200' },
  { id: 'ready', title: 'Ready', color: 'bg-green-50 border-green-200' },
  { id: 'delivered', title: 'Delivered', color: 'bg-gray-50 border-gray-200' },
  { id: 'cancelled', title: 'Cancelled', color: 'bg-red-50 border-red-200' },
];

const KanbanBoard: React.FC<KanbanBoardProps> = ({ orders, onStatusChange, isUpdating }) => {
  const [activeOrder, setActiveOrder] = React.useState<Order | null>(null);
  const [optimisticOrders, setOptimisticOrders] = React.useState<Order[]>([]);

  // Use optimistic orders if available, otherwise use props
  React.useEffect(() => {
    setOptimisticOrders(orders);
  }, [orders]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 8px movement before drag starts
      },
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const order = optimisticOrders.find((o) => o._id === event.active.id);
    if (order) {
      // Prevent dragging cancelled orders
      if (order.status === 'cancelled') {
        return;
      }
      setActiveOrder(order);
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveOrder(null);

    if (!over) return;

    const orderId = active.id as string;
    const newStatus = over.id as OrderStatus;

    const order = optimisticOrders.find((o) => o._id === orderId);
    if (!order || order.status === newStatus) return;

    // Prevent moving orders to cancelled status via drag and drop
    if (newStatus === 'cancelled') {
      console.warn('[Kanban] Cannot move orders to cancelled status via drag and drop');
      return;
    }

    // Prevent moving cancelled orders
    if (order.status === 'cancelled') {
      console.warn('[Kanban] Cannot move cancelled orders');
      return;
    }

    const previousStatus = order.status;

    // Optimistic update - move immediately
    setOptimisticOrders((prev) =>
      prev.map((o) =>
        o._id === orderId ? { ...o, status: newStatus } : o
      )
    );

    try {
      // Send backend request
      await onStatusChange(orderId, newStatus, previousStatus);
    } catch (error) {
      // Revert on error
      setOptimisticOrders((prev) =>
        prev.map((o) =>
          o._id === orderId ? { ...o, status: previousStatus } : o
        )
      );
    }
  };

  const handleDragCancel = () => {
    setActiveOrder(null);
  };

  const getOrdersByStatus = (status: OrderStatus) => {
    return optimisticOrders.filter((order) => order.status === status);
  };

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="flex gap-4 overflow-x-auto pb-4 h-[calc(100vh-12rem)]">
        {COLUMNS.map((column) => {
          const columnOrders = getOrdersByStatus(column.id);
          return (
            <SortableContext
              key={column.id}
              id={column.id}
              items={columnOrders.map((o) => o._id)}
              strategy={verticalListSortingStrategy}
            >
              <KanbanColumn
                id={column.id}
                title={column.title}
                color={column.color}
                orders={columnOrders}
                isUpdating={isUpdating}
              />
            </SortableContext>
          );
        })}
      </div>

      <DragOverlay>
        {activeOrder ? (
          <div className="rotate-3 opacity-80">
            <OrderCard order={activeOrder} isDragging />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};

export default KanbanBoard;
