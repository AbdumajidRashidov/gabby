/**
 * Telnyx SMS Provider
 * Handles all SMS operations via Telnyx API
 */

import axios, { AxiosInstance } from 'axios';
import logger from '../../utils/logger';
import {
  TelnyxConfig,
  TelnyxSendSMSRequest,
  TelnyxSendSMSResponse,
  TelnyxSMSResponse,
} from './types';

export class TelnyxSMSProvider {
  private client: AxiosInstance;
  private config: TelnyxConfig;

  constructor(config: TelnyxConfig) {
    this.config = config;

    // Initialize Telnyx HTTP client
    this.client = axios.create({
      baseURL: 'https://api.telnyx.com/v2',
      headers: {
        'Authorization': `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });

    logger.info('Telnyx SMS Provider initialized', {
      phoneNumber: config.phoneNumber,
    });
  }

  /**
   * Send a single SMS message
   */
  async sendSMS(params: {
    to: string;
    from: string;
    text: string;
    webhookUrl?: string;
  }): Promise<TelnyxSMSResponse> {
    try {
      const payload: TelnyxSendSMSRequest = {
        from: params.from,
        to: params.to,
        text: params.text,
        webhook_url: params.webhookUrl || this.config.webhookUrl,
        use_profile_webhooks: true,
      };

      logger.info('Sending SMS via Telnyx', {
        to: params.to,
        from: params.from,
        textLength: params.text.length,
      });

      const response = await this.client.post<TelnyxSendSMSResponse>(
        '/messages',
        payload
      );

      const messageData = response.data.data;

      logger.info('SMS sent successfully via Telnyx', {
        messageId: messageData.id,
        to: params.to,
        status: messageData.to[0]?.status,
      });

      return {
        success: true,
        messageId: messageData.id,
        status: messageData.to[0]?.status,
        cost: messageData.cost ? parseFloat(messageData.cost.amount) : undefined,
      };
    } catch (error: any) {
      logger.error('Failed to send SMS via Telnyx', {
        to: params.to,
        error: error.message,
        response: error.response?.data,
      });

      return {
        success: false,
        error: error.response?.data?.errors?.[0]?.detail || error.message,
      };
    }
  }

  /**
   * Send bulk SMS messages
   */
  async sendBulkSMS(messages: Array<{
    to: string;
    from: string;
    text: string;
  }>): Promise<TelnyxSMSResponse[]> {
    // Telnyx doesn't have a bulk API, so we send in parallel
    const promises = messages.map(msg => this.sendSMS(msg));
    return Promise.all(promises);
  }

  /**
   * Validate phone number format
   */
  validatePhoneNumber(phoneNumber: string): boolean {
    // E.164 format validation
    // Should start with + and have 10-15 digits
    const e164Regex = /^\+[1-9]\d{9,14}$/;
    return e164Regex.test(phoneNumber);
  }

  /**
   * Get provider status
   */
  async getStatus(): Promise<{ healthy: boolean; message?: string }> {
    try {
      // Test API connectivity by fetching account balance
      await this.client.get('/balance');
      return { healthy: true };
    } catch (error: any) {
      logger.error('Telnyx SMS provider health check failed', {
        error: error.message,
      });
      return {
        healthy: false,
        message: error.message,
      };
    }
  }

  /**
   * Verify webhook signature (for security)
   */
  verifyWebhookSignature(
    payload: string,
    signature: string,
    timestamp: string
  ): boolean {
    if (!this.config.publicKey) {
      logger.warn('Telnyx public key not configured, skipping signature verification');
      return true;
    }

    try {
      const crypto = require('crypto');
      const signedPayload = `${timestamp}|${payload}`;

      const expectedSignature = crypto
        .createHmac('sha256', this.config.publicKey)
        .update(signedPayload)
        .digest('hex');

      const isValid = signature === expectedSignature;

      if (!isValid) {
        logger.warn('Invalid Telnyx webhook signature');
      }

      return isValid;
    } catch (error) {
      logger.error('Error verifying Telnyx webhook signature', { error });
      return false;
    }
  }

  /**
   * Get message status
   */
  async getMessageStatus(messageId: string): Promise<{
    status: string;
    delivered: boolean;
    error?: string;
  }> {
    try {
      const response = await this.client.get(`/messages/${messageId}`);
      const message = response.data.data;

      return {
        status: message.to[0]?.status || 'unknown',
        delivered: message.to[0]?.status === 'delivered',
      };
    } catch (error: any) {
      logger.error('Failed to get message status', {
        messageId,
        error: error.message,
      });

      return {
        status: 'error',
        delivered: false,
        error: error.message,
      };
    }
  }
}

// Export singleton instance
let telnyxSMSProvider: TelnyxSMSProvider | null = null;

export function getTelnyxSMSProvider(): TelnyxSMSProvider {
  if (!telnyxSMSProvider) {
    const config: TelnyxConfig = {
      apiKey: process.env.TELNYX_API_KEY || '',
      publicKey: process.env.TELNYX_PUBLIC_KEY,
      phoneNumber: process.env.TELNYX_PHONE_NUMBER || '',
      webhookUrl: process.env.TELNYX_WEBHOOK_URL,
    };

    if (!config.apiKey || !config.phoneNumber) {
      throw new Error(
        'Telnyx configuration missing. Please set TELNYX_API_KEY and TELNYX_PHONE_NUMBER'
      );
    }

    telnyxSMSProvider = new TelnyxSMSProvider(config);
  }

  return telnyxSMSProvider;
}
