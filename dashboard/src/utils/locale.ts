/**
 * Locale-specific formatting utilities for frontend
 *
 * Provides currency, phone, and other format functions based on shop language
 */

export type LanguageCode = 'en' | 'uz';

export interface LocaleConfig {
  languageCode: LanguageCode;
  languageName: string;
  currencySymbol: string;
  currencyName: string;
  phoneFormat: string;
  phoneExample: string;
  countryName: string;
}

// English (UK) Configuration
const ENGLISH_UK_CONFIG: LocaleConfig = {
  languageCode: 'en',
  languageName: 'English',
  currencySymbol: '£',
  currencyName: 'GBP',
  phoneFormat: '+44 XXXX XXXXXX',
  phoneExample: '+44 7912 345678',
  countryName: 'United Kingdom',
};

// Uzbek Configuration
const UZBEK_CONFIG: LocaleConfig = {
  languageCode: 'uz',
  languageName: 'Uzbek',
  currencySymbol: "so'm",
  currencyName: 'UZS',
  phoneFormat: '+998 XX XXX XX XX',
  phoneExample: '+998 90 123 45 67',
  countryName: "O'zbekiston",
};

const LOCALE_REGISTRY: Record<string, LocaleConfig> = {
  en: ENGLISH_UK_CONFIG,
  'en-GB': ENGLISH_UK_CONFIG,
  'en-US': ENGLISH_UK_CONFIG,
  uz: UZBEK_CONFIG,
  'uz-UZ': UZBEK_CONFIG,
};

/**
 * Get locale configuration for a language
 */
export function getLocaleConfig(language?: string): LocaleConfig {
  if (!language) return ENGLISH_UK_CONFIG;

  const normalized = language.toLowerCase();

  // Try exact match
  if (LOCALE_REGISTRY[normalized]) {
    return LOCALE_REGISTRY[normalized];
  }

  // Try base language
  const base = normalized.split('-')[0];
  if (LOCALE_REGISTRY[base]) {
    return LOCALE_REGISTRY[base];
  }

  // Default to English
  return ENGLISH_UK_CONFIG;
}

/**
 * Format currency amount according to locale
 */
export function formatCurrency(amount: number, language?: string): string {
  const locale = getLocaleConfig(language);

  if (locale.languageCode === 'uz') {
    // Uzbek: "50 000 so'm"
    const formatted = Math.round(amount).toLocaleString('en-US').replace(/,/g, ' ');
    return `${formatted} ${locale.currencySymbol}`;
  } else {
    // English: "£12.50"
    return `${locale.currencySymbol}${amount.toFixed(2)}`;
  }
}

/**
 * Format phone number according to locale
 */
export function formatPhoneNumber(phone: string, language?: string): string {
  if (!phone) return '';

  const locale = getLocaleConfig(language);

  // Remove all non-digit characters
  const digits = phone.replace(/\D/g, '');

  if (locale.languageCode === 'uz') {
    // Uzbek local format: 90 242 20 54 (no country code)
    if (digits.startsWith('998')) {
      // Convert +998902422054 → 90 242 20 54
      const part1 = digits.slice(3, 5);
      const part2 = digits.slice(5, 8);
      const part3 = digits.slice(8, 10);
      const part4 = digits.slice(10, 12);
      return `${part1} ${part2} ${part3} ${part4}`.trim();
    } else if (digits.length === 9) {
      // Already local format: 902422054 → 90 242 20 54
      const part1 = digits.slice(0, 2);
      const part2 = digits.slice(2, 5);
      const part3 = digits.slice(5, 7);
      const part4 = digits.slice(7, 9);
      return `${part1} ${part2} ${part3} ${part4}`.trim();
    }
  } else {
    // English UK local format: 07912 345678
    if (digits.startsWith('44')) {
      // Convert +447912345678 → 07912 345678
      const rest = digits.slice(2);
      const part1 = rest.slice(0, 5);
      const part2 = rest.slice(5);
      return `0${part1} ${part2}`.trim();
    } else if (digits.startsWith('0') && digits.length >= 10) {
      // Already local format: 07912345678 → 07912 345678
      const part1 = digits.slice(0, 5);
      const part2 = digits.slice(5);
      return `${part1} ${part2}`.trim();
    }
  }

  // Return as-is if can't format
  return phone;
}

/**
 * Get currency symbol for language
 */
export function getCurrencySymbol(language?: string): string {
  return getLocaleConfig(language).currencySymbol;
}

/**
 * Get phone format example for language
 */
export function getPhoneExample(language?: string): string {
  return getLocaleConfig(language).phoneExample;
}

/**
 * Get phone format pattern for language
 */
export function getPhoneFormat(language?: string): string {
  return getLocaleConfig(language).phoneFormat;
}

/**
 * Format time duration according to locale
 */
export function formatTime(minutes: number, language?: string): string {
  const locale = getLocaleConfig(language);

  if (locale.languageCode === 'uz') {
    return `${minutes} daqiqa`;
  } else {
    return `${minutes} minute${minutes !== 1 ? 's' : ''}`;
  }
}

/**
 * Get language display name
 */
export function getLanguageName(language?: string): string {
  return getLocaleConfig(language).languageName;
}

/**
 * Check if language is RTL (Right-to-Left)
 */
export function isRTL(language?: string): boolean {
  // Uzbek uses Latin script (LTR)
  // Add Arabic/Hebrew/etc if needed in future
  return false;
}

/**
 * Format date according to locale
 */
export function formatDate(date: Date | string, language?: string): string {
  const locale = getLocaleConfig(language);
  const dateObj = typeof date === 'string' ? new Date(date) : date;

  if (locale.languageCode === 'uz') {
    // Uzbek date format: DD.MM.YYYY
    const day = dateObj.getDate().toString().padStart(2, '0');
    const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
    const year = dateObj.getFullYear();
    return `${day}.${month}.${year}`;
  } else {
    // UK date format: DD/MM/YYYY
    const day = dateObj.getDate().toString().padStart(2, '0');
    const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
    const year = dateObj.getFullYear();
    return `${day}/${month}/${year}`;
  }
}

/**
 * Format date and time according to locale
 */
export function formatDateTime(date: Date | string, language?: string): string {
  const locale = getLocaleConfig(language);
  const dateObj = typeof date === 'string' ? new Date(date) : date;

  const hours = dateObj.getHours().toString().padStart(2, '0');
  const minutes = dateObj.getMinutes().toString().padStart(2, '0');

  return `${formatDate(dateObj, language)} ${hours}:${minutes}`;
}
