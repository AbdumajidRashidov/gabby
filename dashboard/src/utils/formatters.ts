import { format, formatDistanceToNow } from 'date-fns';

export function formatCurrency(amount: number): string {
  return `£${amount.toFixed(2)}`;
}

export function formatDate(
  date: string | Date,
  formatStr: string = 'dd MMM yyyy, HH:mm'
): string {
  return format(new Date(date), formatStr);
}

export function formatPhone(phone: string): string {
  if (!phone) return '';

  const digits = phone.replace(/\D/g, '');

  // UK local format: 07912 345678
  if (digits.startsWith('44')) {
    const rest = digits.slice(2);
    return `0${rest.slice(0, 4)} ${rest.slice(4)}`.trim();
  } else if (digits.startsWith('0') && digits.length >= 10) {
    return `${digits.slice(0, 5)} ${digits.slice(5)}`.trim();
  }

  return phone;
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
