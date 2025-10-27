import { format, formatDistanceToNow } from 'date-fns';
import {
  formatCurrency as formatCurrencyLocale,
  formatPhoneNumber as formatPhoneLocale,
  formatDateTime as formatDateTimeLocale
} from './locale';

export function formatCurrency(amount: number, language?: string): string {
  return formatCurrencyLocale(amount, language);
}

export function formatDate(
  date: string | Date,
  formatStr: string = 'dd MMM yyyy, HH:mm'
): string {
  return format(new Date(date), formatStr);
}

export function formatPhone(phone: string, language?: string): string {
  return formatPhoneLocale(phone, language);
}

export function formatPostcode(postcode: string): string {
  return postcode.toUpperCase().replace(/\s+/g, ' ').trim();
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (minutes < 60) {
    return `${minutes}m ${secs}s`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

export function formatOrderNumber(orderNumber: number): string {
  return `#${orderNumber.toString().padStart(4, '0')}`;
}

export function getRelativeTime(date: string | Date): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}
