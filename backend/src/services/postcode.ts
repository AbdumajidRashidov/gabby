import axios from 'axios';
import logger from '../utils/logger';

export function validatePostcodeFormat(postcode: string): boolean {
  const regex = /^([A-Z]{1,2}\d{1,2}[A-Z]?)\s*(\d[A-Z]{2})$/i;
  return regex.test(postcode);
}

export function normalizePostcode(postcode: string): string {
  // Remove all spaces and convert to uppercase
  const clean = postcode.replace(/\s/g, '').toUpperCase();

  // Insert space before last 3 characters
  if (clean.length >= 5) {
    return `${clean.slice(0, -3)} ${clean.slice(-3)}`;
  }

  return clean;
}

export async function getPostcodeInfo(postcode: string): Promise<any> {
  try {
    const normalized = normalizePostcode(postcode);
    const response = await axios.get(`https://api.postcodes.io/postcodes/${normalized}`);

    if (response.data && response.data.result) {
      return {
        valid: true,
        latitude: response.data.result.latitude,
        longitude: response.data.result.longitude,
        region: response.data.result.region,
        district: response.data.result.admin_district,
        postcode: response.data.result.postcode,
      };
    }

    return { valid: false };
  } catch (error) {
    logger.error('Postcode API error', { postcode, error });
    return { valid: false };
  }
}

export function getPostcodePrefix(postcode: string): string {
  const normalized = normalizePostcode(postcode);
  // Extract area code (e.g., "SW1" from "SW1A 2AA")
  const match = normalized.match(/^([A-Z]{1,2}\d{1,2}[A-Z]?)/);
  return match ? match[1] : '';
}
