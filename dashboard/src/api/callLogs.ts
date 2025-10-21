import apiClient from './client';
import { CallLog } from '../types';

export interface CallLogsResponse {
  success: boolean;
  count: number;
  callLogs: CallLog[];
}

// Get call logs
export async function getCallLogs(shopId?: string): Promise<CallLogsResponse> {
  const params = shopId ? { shopId } : {};
  const response = await apiClient.get('/api/call-logs', { params });
  return response.data;
}
