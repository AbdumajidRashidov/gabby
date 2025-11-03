/**
 * Telnyx Provider Types
 * Unified types for Voice and SMS services
 */

// ============================================
// VOICE TYPES
// ============================================

export interface TelnyxCallWebhook {
  data: {
    event_type: string;
    id: string;
    occurred_at: string;
    payload: {
      call_control_id: string;
      call_leg_id: string;
      call_session_id: string;
      client_state?: string;
      connection_id: string;
      from: string;
      to: string;
      direction: 'incoming' | 'outgoing';
      state: 'parked' | 'answered' | 'hangup' | 'bridging' | 'active';
      start_time?: string;
      answer_time?: string;
      end_time?: string;
      hangup_cause?: string;
      hangup_source?: string;
      sip_notify_response?: number;
    };
  };
  meta: {
    attempt: number;
    delivered_to: string;
  };
}

export interface TelnyxAnswerCallRequest {
  call_control_id: string;
  client_state?: string;
  webhook_url?: string;
  webhook_url_method?: 'POST' | 'GET';
}

export interface TelnyxTransferCallRequest {
  call_control_id: string;
  to: string;
  from?: string;
  client_state?: string;
  webhook_url?: string;
}

export interface TelnyxHangupRequest {
  call_control_id: string;
  client_state?: string;
}

// ============================================
// SMS TYPES
// ============================================

export interface TelnyxSMSWebhook {
  data: {
    event_type: string;
    id: string;
    occurred_at: string;
    payload: {
      id: string;
      type: 'SMS';
      direction: 'inbound' | 'outbound';
      from: {
        phone_number: string;
        carrier?: string;
      };
      to: Array<{
        phone_number: string;
        status?: string;
        carrier?: string;
      }>;
      text: string;
      completed_at?: string;
      sent_at?: string;
      received_at?: string;
      cost?: {
        amount: string;
        currency: string;
      };
      errors?: Array<{
        code: string;
        title: string;
        detail: string;
      }>;
    };
  };
  meta: {
    attempt: number;
    delivered_to: string;
  };
}

export interface TelnyxSendSMSRequest {
  from: string;
  to: string;
  text: string;
  webhook_url?: string;
  webhook_failover_url?: string;
  use_profile_webhooks?: boolean;
  messaging_profile_id?: string;
}

export interface TelnyxSendSMSResponse {
  data: {
    id: string;
    type: 'SMS';
    direction: 'outbound';
    from: {
      phone_number: string;
    };
    to: Array<{
      phone_number: string;
      status: string;
    }>;
    text: string;
    sent_at: string;
    completed_at?: string;
    cost?: {
      amount: string;
      currency: string;
    };
    errors?: Array<{
      code: string;
      title: string;
      detail: string;
    }>;
  };
}

// ============================================
// CONFIGURATION
// ============================================

export interface TelnyxConfig {
  apiKey: string;
  publicKey?: string; // For webhook signature verification
  phoneNumber: string;
  appId?: string;
  webhookUrl?: string;
}

// ============================================
// RESPONSE TYPES
// ============================================

export interface TelnyxVoiceResponse {
  success: boolean;
  callControlId?: string;
  error?: string;
}

export interface TelnyxSMSResponse {
  success: boolean;
  messageId?: string;
  status?: string;
  cost?: number;
  error?: string;
}

// ============================================
// WEBHOOK EVENT TYPES
// ============================================

export enum TelnyxVoiceEventType {
  CALL_INITIATED = 'call.initiated',
  CALL_ANSWERED = 'call.answered',
  CALL_HANGUP = 'call.hangup',
  CALL_BRIDGED = 'call.bridged',
  CALL_MACHINE_DETECTION_ENDED = 'call.machine.detection.ended',
  CALL_MACHINE_GREETING_ENDED = 'call.machine.greeting.ended',
  CALL_SPEAK_ENDED = 'call.speak.ended',
  CALL_PLAYBACK_ENDED = 'call.playback.ended',
  CALL_DTMF_RECEIVED = 'call.dtmf.received',
}

export enum TelnyxSMSEventType {
  MESSAGE_SENT = 'message.sent',
  MESSAGE_DELIVERED = 'message.delivered',
  MESSAGE_FAILED = 'message.sending_failed',
  MESSAGE_RECEIVED = 'message.received',
  MESSAGE_FINALIZED = 'message.finalized',
}
