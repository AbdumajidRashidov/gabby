import { OrderStatus } from '@/types';

export const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  ready: 'Ready',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const ORDER_STATUS_LABELS_UZ: Record<OrderStatus, string> = {
  pending: 'Kutilmoqda',
  confirmed: 'Tasdiqlangan',
  preparing: 'Tayyorlanmoqda',
  ready: 'Tayyor',
  out_for_delivery: 'Yo\'lda',
  delivered: 'Yetkazib berilgan',
  cancelled: 'Bekor qilingan',
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  preparing: 'bg-purple-100 text-purple-800',
  ready: 'bg-green-100 text-green-800',
  out_for_delivery: 'bg-blue-100 text-blue-800',
  delivered: 'bg-green-600 text-white',
  cancelled: 'bg-red-100 text-red-800',
};

export const MENU_CATEGORIES = [
  { value: 'pizza', label: 'Pizzas' },
  { value: 'sides', label: 'Sides' },
  { value: 'drinks', label: 'Drinks' },
  { value: 'desserts', label: 'Desserts' },
];

export const MENU_CATEGORIES_UZ = [
  { value: 'pizza', label: 'Pitsalar' },
  { value: 'sides', label: 'Garnirlar' },
  { value: 'drinks', label: 'Ichimliklar' },
  { value: 'desserts', label: 'Dessertlar' },
];

export const DAYS_OF_WEEK = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];
