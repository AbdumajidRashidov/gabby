/**
 * Telnyx Provider - Main Export
 * Unified Voice + SMS provider for Telnyx
 */

export * from './types';
export * from './TelnyxSMSProvider';
export * from './TelnyxVoiceProvider';

// Re-export singleton getters for convenience
export { getTelnyxSMSProvider } from './TelnyxSMSProvider';
export { getTelnyxVoiceProvider } from './TelnyxVoiceProvider';
