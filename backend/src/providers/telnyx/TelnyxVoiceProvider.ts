/**
 * Telnyx Voice Provider
 * Handles incoming/outgoing calls via Telnyx Call Control API
 */

import axios, { AxiosInstance } from 'axios';
import logger from '../../utils/logger';
import {
  TelnyxConfig,
  TelnyxCallWebhook,
  TelnyxAnswerCallRequest,
  TelnyxTransferCallRequest,
  TelnyxHangupRequest,
  TelnyxVoiceResponse,
  TelnyxVoiceEventType,
} from './types';

export class TelnyxVoiceProvider {
  private client: AxiosInstance;
  private config: TelnyxConfig;

  constructor(config: TelnyxConfig) {
    this.config = config;

    // Initialize Telnyx Call Control API client
    this.client = axios.create({
      baseURL: 'https://api.telnyx.com/v2',
      headers: {
        'Authorization': `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });

    logger.info('Telnyx Voice Provider initialized', {
      phoneNumber: config.phoneNumber,
    });
  }

  /**
   * Answer an incoming call
   */
  async answerCall(params: {
    callControlId: string;
    clientState?: string;
    webhookUrl?: string;
  }): Promise<TelnyxVoiceResponse> {
    try {
      const payload: TelnyxAnswerCallRequest = {
        call_control_id: params.callControlId,
        client_state: params.clientState,
        webhook_url: params.webhookUrl || this.config.webhookUrl,
        webhook_url_method: 'POST',
      };

      logger.info('Answering call via Telnyx', {
        callControlId: params.callControlId,
      });

      await this.client.post(
        `/calls/${params.callControlId}/actions/answer`,
        payload
      );

      return {
        success: true,
        callControlId: params.callControlId,
      };
    } catch (error: any) {
      logger.error('Failed to answer call via Telnyx', {
        callControlId: params.callControlId,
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
   * Transfer call to SIP URI (e.g., LiveKit)
   */
  async transferCall(params: {
    callControlId: string;
    sipUri: string;
    from?: string;
    clientState?: string;
  }): Promise<TelnyxVoiceResponse> {
    try {
      const payload: TelnyxTransferCallRequest = {
        call_control_id: params.callControlId,
        to: params.sipUri,
        from: params.from || this.config.phoneNumber,
        client_state: params.clientState,
      };

      logger.info('Transferring call to SIP URI via Telnyx', {
        callControlId: params.callControlId,
        sipUri: params.sipUri,
      });

      await this.client.post(
        `/calls/${params.callControlId}/actions/transfer`,
        payload
      );

      return {
        success: true,
        callControlId: params.callControlId,
      };
    } catch (error: any) {
      logger.error('Failed to transfer call via Telnyx', {
        callControlId: params.callControlId,
        sipUri: params.sipUri,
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
   * Hangup a call
   */
  async hangupCall(params: {
    callControlId: string;
    clientState?: string;
  }): Promise<TelnyxVoiceResponse> {
    try {
      const payload: TelnyxHangupRequest = {
        call_control_id: params.callControlId,
        client_state: params.clientState,
      };

      logger.info('Hanging up call via Telnyx', {
        callControlId: params.callControlId,
      });

      await this.client.post(
        `/calls/${params.callControlId}/actions/hangup`,
        payload
      );

      return {
        success: true,
        callControlId: params.callControlId,
      };
    } catch (error: any) {
      logger.error('Failed to hangup call via Telnyx', {
        callControlId: params.callControlId,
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
   * Speak text to caller (TTS)
   */
  async speak(params: {
    callControlId: string;
    text: string;
    voice?: string;
    language?: string;
  }): Promise<TelnyxVoiceResponse> {
    try {
      const payload = {
        call_control_id: params.callControlId,
        payload: params.text,
        voice: params.voice || 'female',
        language: params.language || 'en-GB',
      };

      logger.info('Speaking text via Telnyx', {
        callControlId: params.callControlId,
        textLength: params.text.length,
      });

      await this.client.post(
        `/calls/${params.callControlId}/actions/speak`,
        payload
      );

      return {
        success: true,
        callControlId: params.callControlId,
      };
    } catch (error: any) {
      logger.error('Failed to speak via Telnyx', {
        callControlId: params.callControlId,
        error: error.message,
      });

      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Parse Telnyx webhook event
   */
  parseWebhook(body: TelnyxCallWebhook): {
    eventType: string;
    callControlId: string;
    from: string;
    to: string;
    direction: string;
    state: string;
    payload: any;
  } {
    const { data } = body;
    const { payload } = data;

    return {
      eventType: data.event_type,
      callControlId: payload.call_control_id,
      from: payload.from,
      to: payload.to,
      direction: payload.direction,
      state: payload.state,
      payload: payload,
    };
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
   * Get call status
   */
  async getCallStatus(callControlId: string): Promise<{
    state: string;
    from: string;
    to: string;
    duration?: number;
  } | null> {
    try {
      const response = await this.client.get(`/calls/${callControlId}`);
      const call = response.data.data;

      return {
        state: call.state,
        from: call.from,
        to: call.to,
        duration: call.duration,
      };
    } catch (error: any) {
      logger.error('Failed to get call status', {
        callControlId,
        error: error.message,
      });
      return null;
    }
  }

  /**
   * Get provider health status
   */
  async getStatus(): Promise<{ healthy: boolean; message?: string }> {
    try {
      // Test API connectivity
      await this.client.get('/available_phone_numbers');
      return { healthy: true };
    } catch (error: any) {
      logger.error('Telnyx Voice provider health check failed', {
        error: error.message,
      });
      return {
        healthy: false,
        message: error.message,
      };
    }
  }
}

// Export singleton instance
let telnyxVoiceProvider: TelnyxVoiceProvider | null = null;

export function getTelnyxVoiceProvider(): TelnyxVoiceProvider {
  if (!telnyxVoiceProvider) {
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

    telnyxVoiceProvider = new TelnyxVoiceProvider(config);
  }

  return telnyxVoiceProvider;
}
