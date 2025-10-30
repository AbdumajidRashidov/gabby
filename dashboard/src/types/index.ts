export interface Shop {
  _id: string;
  name: string;
  phone: string;
  email: string;
  ownerMobile: string;
  menu: MenuItem[];
  deliveryAreas: string[];
  openingHours: OpeningHours;
  discounts: Discount[];
  printerConfig?: PrinterConfig;
  posWebhook?: string;
  settings: ShopSettings;
  apiKey: string;
  createdAt: string;
  updatedAt: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  category: 'pizza' | 'sides' | 'drinks' | 'desserts';
  sizes?: Record<string, number>;
  price?: number;
  available: boolean;
  imageUrl?: string;
}

export interface Order {
  _id: string;
  orderNumber: number;
  shopId: string;
  customerName: string;
  customerPhone: string;
  orderType: 'delivery' | 'collection';
  items: OrderItem[];
  total: number;
  subtotal?: number;
  discount?: number;
  discountApplied?: string;
  deliveryFee?: number;
  status: OrderStatus;
  specialInstructions?: string;
  address?: Address;
  estimatedTime?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  menuItemId?: string;
  name: string;
  size?: string;
  quantity: number;
  price: number;
  specialInstructions?: string;
}

export interface Address {
  line1?: string;
  line2?: string;
  city?: string;
  postcode?: string;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export interface OpeningHours {
  [key: string]: DayHours;
}

export interface DayHours {
  open: string;
  close: string;
  closed: boolean;
}

export interface ShopSettings {
  minimumDeliveryOrder: number;
  deliveryFee: number;
  estimatedDeliveryTime: number;
  estimatedCollectionTime: number;
  acceptingOrders: boolean;
  language?: 'en' | 'uz';  // Voice agent language: en (English) or uz (Uzbek)
}

export interface BuyXGetY {
  buyQuantity: number;
  getQuantity: number;
  itemNameContains?: string;
  category?: 'pizza' | 'sides' | 'drinks' | 'desserts';
}

export interface DiscountConditions {
  orderType?: 'delivery' | 'collection';
  minSubtotal?: number;
  daysOfWeek?: number[]; // 0 = Sunday, 1 = Monday, etc.
  category?: 'pizza' | 'sides' | 'drinks' | 'desserts';
  itemNameContains?: string;
}

export interface Discount {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  type: 'percentage' | 'fixed_amount' | 'buy_x_get_y';
  value: number; // For percentage (0-100) or fixed amount
  conditions?: DiscountConditions;
  buyXGetY?: BuyXGetY;
}

export interface PrinterConfig {
  type: 'network' | 'usb';
  host?: string;
  port?: number;
  devicePath?: string;
}

export interface CallLog {
  _id: string;
  callSid: string;
  shopId: string;
  customerPhone: string;
  duration?: number;
  status: string;
  orderId?: string;
  transcript?: string;
  createdAt: string;
}

export interface Analytics {
  totalOrders: number;
  totalRevenue: number;
  averageOrderValue: number;
  deliveryOrders: number;
  collectionOrders: number;
  popularItems: { name: string; count: number }[];
  peakHours: { hour: number; orders: number }[];
  revenueByDay: { date: string; revenue: number }[];
}

export interface OrderFilters {
  shopId?: string;
  status?: OrderStatus;
  date?: string;
  search?: string;
  limit?: number;
  page?: number;
  sortBy?: 'createdAt' | 'orderNumber' | 'total' | 'status';
  sortOrder?: 'asc' | 'desc';
}

export interface PaginationMeta {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  limit: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedOrdersResponse {
  success: boolean;
  orders: Order[];
  pagination: PaginationMeta;
}

export interface ShopWithMetrics extends Shop {
  metrics: {
    totalOrders: number;
    recentOrders: number;
    totalRevenue: number;
    recentRevenue: number;
    successRate: number;
    activeOrders: number;
    healthScore: number;
    healthStatus: 'healthy' | 'warning' | 'critical';
  };
}
