import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Clock, MapPin, Package, Phone, User } from 'lucide-react';
import { Order } from '../types';
import { formatCurrency, formatPhone } from '../utils/formatters';
import { useShopLanguage } from '../hooks/useShopLanguage';
import { useTranslation } from '@/hooks/useTranslation';

interface OrderCardProps {
  order: Order;
  isDragging?: boolean;
}

const OrderCard: React.FC<OrderCardProps> = ({ order, isDragging }) => {
  // Disable dragging for cancelled orders
  const isCancelled = order.status === 'cancelled';
  const language = useShopLanguage();
  const { t } = useTranslation();

  const { attributes, listeners, setNodeRef, transform, transition, isDragging: isSortableDragging } = useSortable({
    id: order._id,
    disabled: isCancelled, // Disable sortable for cancelled orders
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const dragging = isDragging || isSortableDragging;

  const formatTime = (date: string) => {
    return new Date(date).toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getOrderTypeColor = (type: string) => {
    return type === 'delivery' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800';
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...(!isCancelled ? listeners : {})} // Only attach listeners if not cancelled
      className={`bg-white rounded-lg border-2 p-4 transition-shadow ${
        isCancelled
          ? 'border-red-300 bg-red-50 opacity-75 cursor-not-allowed'
          : 'border-gray-200 cursor-move hover:shadow-md'
      } ${dragging ? 'opacity-50 shadow-lg' : ''}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <h4 className="font-bold text-lg text-gray-900">#{order.orderNumber}</h4>
          <span className="text-xs text-gray-500">{formatTime(order.createdAt)}</span>
        </div>
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getOrderTypeColor(order.orderType)}`}>
          {order.orderType === 'delivery' ? t('orders.delivery') : t('orders.collection')}
        </span>
      </div>

      {/* Customer Info */}
      <div className="space-y-2 mb-3">
        <div className="flex items-center gap-2 text-sm text-gray-700">
          <User className="w-4 h-4 flex-shrink-0" />
          <span className="font-medium">{order.customerName}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Phone className="w-4 h-4 flex-shrink-0" />
          <span>{formatPhone(order.customerPhone, language)}</span>
        </div>
        {order.orderType === 'delivery' && order.address && (
          <div className="flex items-start gap-2 text-sm text-gray-600">
            <MapPin className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              {order.address.line1 && <div>{order.address.line1}</div>}
              {order.address.line2 && <div>{order.address.line2}</div>}
              {order.address.city && <div>{order.address.city}</div>}
              {order.address.postcode && <div className="font-medium">{order.address.postcode}</div>}
            </div>
          </div>
        )}
      </div>

      {/* Items */}
      <div className="mb-3 pb-3 border-b border-gray-200">
        <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
          <Package className="w-3 h-3" />
          <span>{t('orders.itemCount', { count: order.items.length })}</span>
        </div>
        <div className="space-y-1">
          {order.items.slice(0, 3).map((item, index) => (
            <div key={index} className="flex items-start justify-between text-sm text-gray-700 gap-2">
              <div className="flex-1">
                <span className="font-medium">{item.quantity}x</span> {item.name}
                {item.size && <span className="text-gray-500 text-xs ml-1">({item.size})</span>}
              </div>
              <span className="text-gray-900 font-medium whitespace-nowrap">
                {formatCurrency(item.price * item.quantity, language)}
              </span>
            </div>
          ))}
          {order.items.length > 3 && (
            <div className="text-xs text-gray-500 italic">{t('orders.more', { count: order.items.length - 3 })}</div>
          )}
        </div>
      </div>

      {/* Total Breakdown - only show if there's something to display */}
      {((order.subtotal !== undefined && order.subtotal !== null) ||
        (order.discount && order.discount > 0) ||
        (order.orderType === 'delivery' && order.deliveryFee !== undefined && order.deliveryFee !== null && order.deliveryFee > 0)) && (
        <div className="mb-3 pb-3 border-b border-gray-200 space-y-1">
          {/* Show subtotal if available */}
          {(order.subtotal !== undefined && order.subtotal !== null) && (
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>{t('orders.subtotal')}</span>
              <span>{formatCurrency(order.subtotal, language)}</span>
            </div>
          )}

          {/* Show discount if it exists and is greater than 0 */}
          {order.discount && order.discount > 0 && (
            <div className="flex items-center justify-between text-sm text-green-600">
              <span className="flex items-center gap-1">
                {t('orders.discount')}
                {order.discountApplied && (
                  <span className="text-xs text-gray-500">({order.discountApplied})</span>
                )}
              </span>
              <span>-{formatCurrency(order.discount, language)}</span>
            </div>
          )}

          {/* Show delivery fee if it exists and is greater than 0 */}
          {order.orderType === 'delivery' && order.deliveryFee !== undefined && order.deliveryFee !== null && order.deliveryFee > 0 && (
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>{t('orders.deliveryFee')}</span>
              <span>{formatCurrency(order.deliveryFee, language)}</span>
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs text-gray-500 mb-1">{t('orders.total')}</div>
          <div className="text-lg font-bold text-gray-900">{formatCurrency(order.total, language)}</div>
        </div>
        {order.estimatedTime && (
          <div className="flex items-center gap-1 text-xs text-gray-600">
            <Clock className="w-3 h-3" />
            <span>{formatTime(order.estimatedTime)}</span>
          </div>
        )}
      </div>

      {/* Special Instructions */}
      {order.specialInstructions && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <p className="text-xs text-gray-600 italic">"{order.specialInstructions}"</p>
        </div>
      )}
    </div>
  );
};

export default OrderCard;
