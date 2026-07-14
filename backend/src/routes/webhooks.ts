import { Router, Request, Response } from 'express';
import { AccessToken, RoomServiceClient } from 'livekit-server-sdk';
import Shop from '../models/Shop';
import CallLog from '../models/CallLog';
import logger from '../utils/logger';
import { getTelnyxVoiceProvider, TelnyxVoiceEventType, TelnyxCallWebhook, TelnyxSMSWebhook, TelnyxSMSEventType } from '../providers/telnyx';
import { telnyxWebhookAuth } from '../middleware/telnyxWebhook';

const router = Router();

const livekitUrl = process.env.LIVEKIT_URL || '';
const livekitApiKey = process.env.LIVEKIT_API_KEY || '';
const livekitApiSecret = process.env.LIVEKIT_API_SECRET || '';
const livekitSipTrunk = process.env.LIVEKIT_SIP_TRUNK || '';

// Telnyx call_control_ids look like "v3:AbC…"; a colon is illegal in a SIP
// userinfo part and would corrupt the callee→room mapping, so strip the id
// to a SIP-safe character set when building room names.
function roomNameForCall(callControlId: string): string {
  return `order-${callControlId.replace(/[^A-Za-z0-9_-]/g, '')}`;
}

// POST /webhooks/telnyx/voice - Telnyx incoming call webhook
router.post('/telnyx/voice', telnyxWebhookAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const webhook = req.body as TelnyxCallWebhook;
    const voiceProvider = getTelnyxVoiceProvider();

    // Parse webhook
    const { eventType, callControlId, from, to, payload } = voiceProvider.parseWebhook(webhook);

    logger.info('Telnyx voice webhook received', {
      eventType,
      callControlId,
      from,
      to
    });

    // Handle different event types
    if (eventType === TelnyxVoiceEventType.CALL_INITIATED) {
      // Find shop by phone number
      const shop = await Shop.findOne({ phone: to });

      if (!shop) {
        logger.warn('Shop not found for phone number', { phone: to });

        // Speak error message and hangup
        await voiceProvider.answerCall({ callControlId });

        await voiceProvider.speak({
          callControlId,
          text: 'Sorry, this number is not configured. Please contact support.',
          language: 'en-GB',
        });

        setTimeout(async () => {
          await voiceProvider.hangupCall({ callControlId });
        }, 3000);

        res.status(200).json({ message: 'Call will be terminated' });
        return;
      }

      // Check if shop is accepting orders
      if (!shop.settings.acceptingOrders) {
        logger.info('Shop not accepting orders', { shopId: shop._id });

        await voiceProvider.answerCall({ callControlId });

        await voiceProvider.speak({
          callControlId,
          text: `Thank you for calling ${shop.name}. We are not currently taking orders. Please try again later.`,
          language: 'en-GB',
        });

        setTimeout(async () => {
          await voiceProvider.hangupCall({ callControlId });
        }, 5000);

        res.status(200).json({ message: 'Shop closed message sent' });
        return;
      }

      // Answer the call
      await voiceProvider.answerCall({ callControlId });

      // Create LiveKit room
      const roomName = roomNameForCall(callControlId);
      const roomService = new RoomServiceClient(livekitUrl, livekitApiKey, livekitApiSecret);

      try {
        await roomService.createRoom({
          name: roomName,
          emptyTimeout: 60,
          metadata: JSON.stringify({
            shopId: (shop._id as any).toString(),
            callSid: callControlId,
            customerPhone: from,
          }),
        });

        logger.info('LiveKit room created', { roomName, shopId: shop._id });
      } catch (error) {
        logger.error('Failed to create LiveKit room', { error, roomName });

        await voiceProvider.speak({
          callControlId,
          text: 'Sorry, we are having technical difficulties. Please call back in a few minutes.',
          language: 'en-GB',
        });

        setTimeout(async () => {
          await voiceProvider.hangupCall({ callControlId });
        }, 5000);

        res.status(200).json({ message: 'Room creation failed, call terminated' });
        return;
      }

      // Create call log
      const callLog = new CallLog({
        callSid: callControlId,
        shopId: shop._id,
        customerPhone: from,
        status: 'in-progress',
      });

      await callLog.save();

      // Generate SIP URI for LiveKit
      const sipUri = `sip:${roomName}@${livekitSipTrunk}`;

      // Transfer call to LiveKit
      const transferResult = await voiceProvider.transferCall({
        callControlId,
        sipUri,
        from: to,
      });

      if (!transferResult.success) {
        logger.error('Failed to transfer call to LiveKit', { callControlId, sipUri, error: transferResult.error });

        await voiceProvider.speak({
          callControlId,
          text: 'Sorry, we are having technical difficulties. Please call back in a few minutes.',
          language: 'en-GB',
        });

        setTimeout(async () => {
          await voiceProvider.hangupCall({ callControlId });
        }, 5000);

        res.status(200).json({ message: 'Transfer failed, call terminated' });
        return;
      }

      logger.info('Call transferred to LiveKit', {
        callControlId,
        roomName,
        sipUri
      });

      res.status(200).json({ message: 'Call transferred to LiveKit' });
    } else if (eventType === TelnyxVoiceEventType.CALL_HANGUP) {
      // Handle call hangup
      const callLog = await CallLog.findOne({ callSid: callControlId });

      if (callLog) {
        callLog.status = 'completed';
        await callLog.save();
      }

      // Clean up LiveKit room
      const roomName = roomNameForCall(callControlId);
      try {
        const roomService = new RoomServiceClient(livekitUrl, livekitApiKey, livekitApiSecret);
        await roomService.deleteRoom(roomName);
        logger.info('LiveKit room deleted', { roomName });
      } catch (error) {
        logger.error('Failed to delete LiveKit room', { error, roomName });
      }

      res.status(200).json({ message: 'Call ended' });
    } else {
      // Handle other events (answered, bridged, etc.)
      res.status(200).json({ message: 'Event received' });
    }
  } catch (error) {
    logger.error('Telnyx voice webhook error', { error });
    // 200 so Telnyx does not retry: voice events are real-time and a retry
    // seconds later is meaningless; failures are logged for investigation.
    res.status(200).json({ message: 'Event received (processing error logged)' });
  }
});

// POST /webhooks/telnyx/sms - Telnyx SMS webhook
router.post('/telnyx/sms', telnyxWebhookAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const webhook = req.body as TelnyxSMSWebhook;
    const { data } = webhook;
    const { event_type, payload } = data;

    logger.info('Telnyx SMS webhook received', {
      eventType: event_type,
      messageId: payload.id,
      from: payload.from.phone_number,
      to: payload.to[0]?.phone_number,
      direction: payload.direction,
    });

    // Handle different SMS events
    if (event_type === TelnyxSMSEventType.MESSAGE_RECEIVED) {
      // Handle incoming SMS (if needed in future)
      logger.info('Incoming SMS received', {
        from: payload.from.phone_number,
        text: payload.text,
      });
    } else if (event_type === TelnyxSMSEventType.MESSAGE_SENT) {
      logger.info('SMS sent successfully', {
        messageId: payload.id,
        to: payload.to[0]?.phone_number,
      });
    } else if (event_type === TelnyxSMSEventType.MESSAGE_DELIVERED) {
      logger.info('SMS delivered successfully', {
        messageId: payload.id,
        to: payload.to[0]?.phone_number,
      });
    } else if (event_type === TelnyxSMSEventType.MESSAGE_FAILED) {
      logger.error('SMS delivery failed', {
        messageId: payload.id,
        to: payload.to[0]?.phone_number,
        errors: payload.errors,
      });
    }

    res.status(200).json({ message: 'Webhook received' });
  } catch (error) {
    logger.error('Telnyx SMS webhook error', { error });
    // 200 so Telnyx does not retry; failures are logged for investigation.
    res.status(200).json({ message: 'Event received (processing error logged)' });
  }
});

export default router;
