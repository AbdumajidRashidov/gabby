import { Request } from 'express';
import { IShop } from '../models/Shop';

export interface AuthenticatedRequest extends Request {
  shop?: IShop | null;
  isSuperAdmin?: boolean;
}

export interface CreateOrderRequest {
  shopId: string;
  customerName: string;
  customerPhone: string;
  orderType: 'delivery' | 'collection';
  items: OrderItem[];
  total: number;
  specialInstructions?: string;
  address?: {
    line1?: string;
    line2?: string;
    city?: string;
    postcode?: string;
  };
}

export interface OrderItem {
  menuItemId?: string;
  name: string;
  size?: string;
  quantity: number;
  price: number;
  specialInstructions?: string;
}

export interface CalculateTotalRequest {
  items: OrderItem[];
  shopId: string;
  orderType: 'delivery' | 'collection';
}

export interface ValidatePostcodeRequest {
  postcode: string;
  shopId: string;
}

export interface TwilioVoiceWebhook {
  CallSid: string;
  From: string;
  To: string;
  CallStatus: string;
  Direction: string;
}

export interface PrinterConfig {
  type: 'network' | 'usb';
  host?: string;
  port?: number;
  devicePath?: string;
}
