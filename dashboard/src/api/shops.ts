import apiClient from './client';
import { Shop } from '../types';

export interface CreateShopData {
  name: string;
  phone: string;
  email: string;
  ownerMobile: string;
  deliveryAreas?: string[];
  menu?: any[];
  settings?: {
    minimumDeliveryOrder?: number;
    deliveryFee?: number;
    estimatedDeliveryTime?: number;
    estimatedCollectionTime?: number;
  };
}

export interface CreateShopResponse {
  success: boolean;
  shop: {
    id: string;
    name: string;
    phone: string;
    apiKey: string;
  };
}

export interface ShopsResponse {
  success: boolean;
  count: number;
  shops: Shop[];
}

export interface ShopResponse {
  success: boolean;
  shop: Shop;
}

// Create a new shop
export async function createShop(data: CreateShopData): Promise<CreateShopResponse> {
  const response = await apiClient.post('/api/shops', data);
  return response.data;
}

// Get all shops (requires auth)
export async function getShops(): Promise<ShopsResponse> {
  const response = await apiClient.get('/api/shops');
  return response.data;
}

// Get shop by ID
export async function getShop(id: string): Promise<ShopResponse> {
  const response = await apiClient.get(`/api/shops/${id}`);
  return response.data;
}

// Update shop (requires auth)
export async function updateShop(id: string, updates: Partial<Shop>): Promise<ShopResponse> {
  const response = await apiClient.patch(`/api/shops/${id}`, updates);
  return response.data;
}

// Delete shop (requires auth)
export async function deleteShop(id: string): Promise<{ success: boolean; message: string }> {
  const response = await apiClient.delete(`/api/shops/${id}`);
  return response.data;
}
