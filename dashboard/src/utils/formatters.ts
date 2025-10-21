import { format, formatDistanceToNow } from 'date-fns';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
  }).format(amount);
}

export function formatDate(
  date: string | Date,
  formatStr: string = 'dd MMM yyyy, HH:mm'
): string {
  return format(new Date(date), formatStr);
}

export function formatPhone(phone: string): string {
  // Format +44XXXXXXXXXX as +44 XXXX XXX XXX
  if (phone.startsWith('+44')) {
    const digits = phone.slice(3);
    return `+44 ${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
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
