import { Router, Request, Response } from 'express';
import { AccessToken, RoomServiceClient } from 'livekit-server-sdk';
import Shop from '../models/Shop';
import CallLog from '../models/CallLog';
import logger from '../utils/logger';

const router = Router();

const livekitUrl = process.env.LIVEKIT_URL || '';
const livekitApiKey = process.env.LIVEKIT_API_KEY || '';
const livekitApiSecret = process.env.LIVEKIT_API_SECRET || '';
const livekitSipTrunk = process.env.LIVEKIT_SIP_TRUNK || '';

// POST /webhooks/voice - Twilio incoming call webhook
router.post('/voice', async (req: Request, res: Response): Promise<void> => {
  try {
    const { From, To, CallSid } = req.body;

    logger.info('Incoming call', { callSid: CallSid, from: From, to: To });

    // Find shop by phone number
    const shop = await Shop.findOne({ phone: To });

    if (!shop) {
      logger.warn('Shop not found for phone number', { phone: To });

      const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice" language="en-GB">Sorry, this number is not configured. Please contact support.</Say>
  <Hangup/>
</Response>`;

      res.type('text/xml');
      res.send(twiml);
      return;
    }

    // Check if shop is accepting orders
    if (!shop.settings.acceptingOrders) {
      logger.info('Shop not accepting orders', { shopId: shop._id });

      const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice" language="en-GB">Thank you for calling ${shop.name}. We are not currently taking orders. Please try again later.</Say>
  <Hangup/>
</Response>`;

      res.type('text/xml');
      res.send(twiml);
      return;
    }

    // Create LiveKit room
    const roomName = `order-${CallSid}`;

    const roomService = new RoomServiceClient(livekitUrl, livekitApiKey, livekitApiSecret);

    try {
      await roomService.createRoom({
        name: roomName,
        emptyTimeout: 60,
        metadata: JSON.stringify({
          shopId: (shop._id as any).toString(),
          callSid: CallSid,
          customerPhone: From,
        }),
      });

      logger.info('LiveKit room created', { roomName, shopId: shop._id });
    } catch (error) {
      logger.error('Failed to create LiveKit room', { error, roomName });
    }

    // Create call log
    const callLog = new CallLog({
      callSid: CallSid,
      shopId: shop._id,
      customerPhone: From,
      status: 'in-progress',
    });

    await callLog.save();

    // Generate SIP URI for LiveKit
    const sipUri = `sip:${roomName}@${livekitSipTrunk}`;

    // TwiML to connect to LiveKit
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Dial>
    <Sip>${sipUri}</Sip>
  </Dial>
</Response>`;

    logger.info('Connecting call to LiveKit', { callSid: CallSid, roomName, sipUri });

    res.type('text/xml');
    res.send(twiml);
  } catch (error) {
    logger.error('Voice webhook error', { error });

    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice" language="en-GB">Sorry, we're experiencing technical difficulties. Please try again later.</Say>
  <Hangup/>
</Response>`;

    res.type('text/xml');
    res.send(twiml);
  }
});

// POST /webhooks/voice/status - Twilio call status webhook
router.post('/voice/status', async (req: Request, res: Response): Promise<void> => {
  try {
    const { CallSid, CallStatus, CallDuration } = req.body;

    logger.info('Call status update', { callSid: CallSid, status: CallStatus, duration: CallDuration });

    // Update call log
    await CallLog.findOneAndUpdate(
      { callSid: CallSid },
      {
        status: CallStatus,
        duration: CallDuration ? parseInt(CallDuration) : undefined,
      }
    );

    // If call is completed/failed, clean up LiveKit room
    if (CallStatus === 'completed' || CallStatus === 'failed' || CallStatus === 'busy' || CallStatus === 'no-answer') {
      const roomName = `order-${CallSid}`;

      try {
        const roomService = new RoomServiceClient(livekitUrl, livekitApiKey, livekitApiSecret);
        await roomService.deleteRoom(roomName);
        logger.info('LiveKit room deleted', { roomName, callStatus: CallStatus });
      } catch (error) {
        logger.error('Failed to delete LiveKit room', { error, roomName });
      }
    }

    res.status(200).send('OK');
  } catch (error) {
    logger.error('Voice status webhook error', { error });
    res.status(500).send('Error');
  }
});

// POST /webhooks/sms/status - Twilio SMS status webhook
router.post('/sms/status', async (req: Request, res: Response): Promise<void> => {
  try {
    const { MessageSid, MessageStatus, To, ErrorCode } = req.body;

    logger.info('SMS status update', {
      messageSid: MessageSid,
      status: MessageStatus,
      to: To,
      errorCode: ErrorCode,
    });

    if (ErrorCode) {
      logger.error('SMS delivery failed', {
        messageSid: MessageSid,
        to: To,
        errorCode: ErrorCode,
      });
    }

    res.status(200).send('OK');
  } catch (error) {
    logger.error('SMS status webhook error', { error });
    res.status(500).send('Error');
  }
});

export default router;
