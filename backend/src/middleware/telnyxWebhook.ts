import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import logger from '../utils/logger';

// Node's crypto needs Ed25519 public keys in SPKI DER; Telnyx supplies the raw
// 32-byte key base64-encoded, so wrap it with the standard SPKI prefix.
const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');

const TOLERANCE_SECONDS = 300;

export function verifyTelnyxSignature(
  publicKeyBase64: string,
  signatureBase64: string,
  timestamp: string,
  rawBody: Buffer
): boolean {
  try {
    const publicKey = crypto.createPublicKey({
      key: Buffer.concat([ED25519_SPKI_PREFIX, Buffer.from(publicKeyBase64, 'base64')]),
      format: 'der',
      type: 'spki',
    });
    const message = Buffer.concat([Buffer.from(`${timestamp}|`), rawBody]);
    return crypto.verify(null, message, publicKey, Buffer.from(signatureBase64, 'base64'));
  } catch (error) {
    logger.error('Telnyx signature verification error', { error });
    return false;
  }
}

export function telnyxWebhookAuth(req: Request, res: Response, next: NextFunction): void {
  const publicKey = process.env.TELNYX_PUBLIC_KEY;

  if (!publicKey) {
    logger.warn(
      'TELNYX_PUBLIC_KEY not set — webhook signature verification is DISABLED. Do not run in production without it.'
    );
    next();
    return;
  }

  const signature = req.headers['telnyx-signature-ed25519'];
  const timestamp = req.headers['telnyx-timestamp'];
  const rawBody = (req as any).rawBody as Buffer | undefined;

  if (typeof signature !== 'string' || typeof timestamp !== 'string' || !rawBody) {
    logger.warn('Telnyx webhook rejected: missing signature headers or raw body');
    res.status(401).json({ error: 'Invalid signature' });
    return;
  }

  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > TOLERANCE_SECONDS) {
    logger.warn('Telnyx webhook rejected: timestamp outside tolerance', { timestamp });
    res.status(401).json({ error: 'Invalid signature' });
    return;
  }

  if (!verifyTelnyxSignature(publicKey, signature, timestamp, rawBody)) {
    logger.warn('Telnyx webhook rejected: invalid signature');
    res.status(401).json({ error: 'Invalid signature' });
    return;
  }

  next();
}
