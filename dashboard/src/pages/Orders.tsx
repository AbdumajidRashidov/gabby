import { useOrders, useUpdateOrderStatus } from '@/hooks/useOrders';
import { Card } from '@/components/ui/Card';
import { formatCurrency, formatOrderNumber, getRelativeTime } from '@/utils/formatters';
import { Truck, Store, ShoppingBag, ChevronDown } from 'lucide-react';
import { useState } from 'react';

const statusOptions = [
  { value: 'pending', label: 'Pending', bg: 'bg-yellow-100', text: 'text-yellow-800' },
  { value: 'confirmed', label: 'Confirmed', bg: 'bg-blue-100', text: 'text-blue-800' },
  { value: 'preparing', label: 'Preparing', bg: 'bg-purple-100', text: 'text-purple-800' },
  { value: 'ready', label: 'Ready', bg: 'bg-green-100', text: 'text-green-800' },
  { value: 'delivered', label: 'Delivered', bg: 'bg-green-600', text: 'text-white' },
];

export function Orders() {
  const { data: orders, isLoading } = useOrders();
  const updateStatus = useUpdateOrderStatus();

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

  return (
    <div className="p-8 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Orders</h1>
          <p className="text-gray-600 mt-1">{orders?.length || 0} total orders</p>
        </div>
      </div>

      {orders && orders.length === 0 ? (
        <Card>
          <div className="text-center py-12 text-gray-500">
            <ShoppingBag className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg">No orders yet</p>
            <p className="text-sm mt-2">Orders will appear here when customers place them</p>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {orders?.map((order) => (
            <Card key={order._id} className="hover:shadow-lg transition-shadow">
              <div className="space-y-4">
                {/* Header */}
                <div className="flex justify-between items-start">
                  <div>
                    <div className="text-2xl font-bold text-gray-900">
                      {formatOrderNumber(order.orderNumber)}
                    </div>
                    <div className="text-gray-600 text-sm mt-1">{order.customerName}</div>
                    <div className="text-gray-500 text-xs">{order.customerPhone}</div>
                  </div>
                  <div className="relative">
                    <select
                      value={order.status}
                      onChange={(e) => updateStatus.mutate({ id: order._id, status: e.target.value })}
                      className={`appearance-none px-3 py-1 pr-8 rounded-full text-xs font-medium cursor-pointer focus:outline-none focus:ring-0 focus:border-transparent ${
                        statusOptions.find(s => s.value === order.status)?.bg || 'bg-gray-100'
                      } ${
                        statusOptions.find(s => s.value === order.status)?.text || 'text-gray-800'
                      }`}
                    >
                      {statusOptions.map((status) => (
                        <option 
                          key={status.value} 
                          value={status.value}
                          className="bg-white text-gray-900"
                        >
                          {status.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Order Type */}
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  {order.orderType === 'delivery' ? (
                    <>
                      <Truck className="w-4 h-4" />
                      <span>Delivery</span>
                    </>
                  ) : (
                    <>
                      <Store className="w-4 h-4" />
                      <span>Collection</span>
                    </>
                  )}
                </div>

                {/* Items */}
                <div className="border-t pt-3 space-y-1">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="text-sm text-gray-700 flex justify-between">
                      <span>
                        {item.quantity}x {item.name} {item.size && `(${item.size})`}
                      </span>
                      <span className="text-gray-500">{formatCurrency(item.price)}</span>
                    </div>
                  ))}
                </div>

                {/* Total */}
                <div className="border-t pt-3 flex justify-between items-center">
                  <span className="font-semibold text-gray-900">Total</span>
                  <span className="text-xl font-bold text-gray-900">
                    {formatCurrency(order.total)}
                  </span>
                </div>

                {/* Time */}
                <div className="text-xs text-gray-500">
                  {getRelativeTime(order.createdAt)}
                </div>

                {/* Address for delivery */}
                {order.orderType === 'delivery' && order.address && (
                  <div className="text-xs text-gray-600 border-t pt-2">
                    <div className="font-medium">Delivery Address:</div>
                    <div>{order.address.line1}</div>
                    {order.address.city && <div>{order.address.city}</div>}
                    <div>{order.address.postcode}</div>
                  </div>
                )}

                {/* Special Instructions */}
                {order.specialInstructions && (
                  <div className="text-xs bg-yellow-50 p-2 rounded border border-yellow-200">
                    <span className="font-medium">Note:</span> {order.specialInstructions}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
