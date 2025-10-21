import apiClient from './client';
import { MenuItem } from '../types';

export interface MenuResponse {
  success: boolean;
  menu: MenuItem[];
}

// Get menu for a shop
export async function getMenu(shopId: string): Promise<MenuResponse> {
  const response = await apiClient.get(`/api/menu/${shopId}`);
  return response.data;
}

// Update entire menu for a shop
export async function updateMenu(shopId: string, menu: MenuItem[]): Promise<MenuResponse> {
  const response = await apiClient.put(`/api/menu/${shopId}`, { menu });
  return response.data;
}
