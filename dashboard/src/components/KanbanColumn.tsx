import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Order, OrderStatus } from '../types';
import OrderCard from './OrderCard';

interface KanbanColumnProps {
  id: OrderStatus;
  title: string;
  color: string;
  orders: Order[];
  isUpdating?: boolean;
}

const KanbanColumn: React.FC<KanbanColumnProps> = ({ id, title, color, orders }) => {
  // Disable dropping into cancelled column
  const isCancelled = id === 'cancelled';

  const { setNodeRef, isOver } = useDroppable({
    id,
    disabled: isCancelled, // Disable dropping into cancelled column
  });

  return (
    <div className="flex flex-col min-w-[320px] w-[320px]">
      <div className={`rounded-lg border-2 ${color} p-3 mb-2`}>
        <h3 className="font-semibold text-gray-800 flex items-center justify-between">
          <span>{title}</span>
          <span className="text-sm bg-white px-2 py-1 rounded-full">{orders.length}</span>
        </h3>
      </div>

      <div
        ref={setNodeRef}
        className={`flex-1 rounded-lg border-2 border-dashed p-2 overflow-y-auto transition-colors ${
          isCancelled
            ? 'border-red-200 bg-red-50 opacity-75'
            : isOver
            ? 'border-blue-400 bg-blue-50'
            : 'border-gray-200 bg-gray-50'
        }`}
      >
        <div className="space-y-2">
          {orders.length === 0 ? (
            <div className="text-center text-gray-400 py-8 text-sm">
              {isOver ? 'Drop here' : 'No orders'}
            </div>
          ) : (
            orders.map((order) => <OrderCard key={order._id} order={order} />)
          )}
        </div>
      </div>
    </div>
  );
};

export default KanbanColumn;
