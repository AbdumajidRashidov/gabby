import 'dotenv/config';
import Bull from 'bull';
import { PrinterService } from '../services/printer';
import { SMSService } from '../services/sms';
import Order from '../models/Order';
import Shop from '../models/Shop';
import logger from '../utils/logger';
import axios from 'axios';

const redisUrl = process.env.REDIS_URL;
if (!redisUrl) {
  logger.error('REDIS_URL environment variable is required');
  throw new Error('REDIS_URL environment variable is required');
}

// Queue definitions
export const orderQueue = new Bull('order-processing', redisUrl, {
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
});
export const printQueue = new Bull('printer', redisUrl, {
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
});
export const smsQueue = new Bull('sms', redisUrl, {
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 3000,
    },
  },
});

// Order processing worker
orderQueue.process('process-order', async (job) => {
  const { orderId } = job.data;

  logger.info('Processing order', { orderId, jobId: job.id });

  try {
    const order = await Order.findById(orderId).populate('shopId');
    if (!order) {
      throw new Error('Order not found');
    }

    const shop = order.shopId as typeof Shop.prototype;

    // Call POS webhook if configured
    if (shop.posWebhook) {
      try {
        await axios.post(
          shop.posWebhook,
          {
            orderId: order._id,
            orderNumber: order.orderNumber,
            items: order.items,
            total: order.total,
            orderType: order.orderType,
            customerName: order.customerName,
            customerPhone: order.customerPhone,
            address: order.address,
            specialInstructions: order.specialInstructions,
          },
          {
            timeout: 10000, // 10 second timeout
            headers: {
              'Content-Type': 'application/json',
            },
          }
        );
        logger.info('POS webhook called successfully', {
          orderId,
          webhook: shop.posWebhook,
          attempt: job.attemptsMade + 1,
        });
      } catch (error: unknown) {
        const err = error as Error & { response?: { status?: number } };
        logger.error('POS webhook failed', {
          orderId,
          webhook: shop.posWebhook,
          attempt: job.attemptsMade + 1,
          error: err.message || 'Unknown error',
          statusCode: err.response?.status,
        });
        // Throw error to trigger retry if attempts remain
        if (job.attemptsMade < 2) {
          throw new Error(`POS webhook failed: ${err.message || 'Unknown error'}`);
        }
        // After all retries exhausted, just log (don't fail the order)
      }
    }

    return {
      orderId,
      status: 'processed',
    };
  } catch (error) {
    logger.error('Order processing failed', { orderId, error });
    throw error;
  }
});

// Print queue worker
printQueue.process('print-order', async (job) => {
  const { orderId } = job.data;

  logger.info('Printing order', { orderId, jobId: job.id, attempt: job.attemptsMade + 1 });

  try {
    const order = await Order.findById(orderId).populate('shopId');
    if (!order) {
      throw new Error('Order not found');
    }

    const shop = order.shopId as typeof Shop.prototype;

    if (shop.printerConfig && shop.printerConfig.type === 'network') {
      await PrinterService.printOrder(order, shop.printerConfig);
      logger.info('Order printed successfully', { orderId, orderNumber: order.orderNumber });
    } else {
      logger.warn('No printer configured for shop', { shopId: shop._id });
    }

    return { orderId, status: 'printed' };
  } catch (error) {
    logger.error('Print job failed', { orderId, error, attempt: job.attemptsMade + 1 });
    throw error;
  }
});

// SMS queue workers
smsQueue.process('send-confirmation', async (job) => {
  const { orderId } = job.data;

  logger.info('Sending confirmation SMS', {
    orderId,
    jobId: job.id,
    attempt: job.attemptsMade + 1,
  });

  try {
    await SMSService.sendOrderConfirmation(orderId);
    await SMSService.sendShopNotification(orderId);
    return { orderId, status: 'sent' };
  } catch (error: any) {
    logger.error('SMS confirmation failed', {
      orderId,
      error: error.message,
      attempt: job.attemptsMade + 1,
      isRecoverable: error.isRecoverable,
    });

    // Only retry if error is recoverable and attempts remain
    if (error.isRecoverable !== false && job.attemptsMade < 2) {
      throw error;
    }

    // Don't retry non-recoverable errors or after exhausting attempts
    logger.warn('SMS confirmation will not be retried', {
      orderId,
      reason: error.isRecoverable === false ? 'non-recoverable' : 'max-attempts',
    });
  }
});

smsQueue.process('send-status-update', async (job) => {
  const { orderId, status } = job.data;

  logger.info('Sending status update SMS', { orderId, status, jobId: job.id });

  try {
    await SMSService.sendStatusUpdate(orderId, status);
    return { orderId, status: 'sent' };
  } catch (error) {
    logger.error('SMS status update failed', { orderId, status, error });
    throw error;
  }
});

smsQueue.process('send-modification', async (job) => {
  const { orderId, changes } = job.data;

  logger.info('Sending modification SMS', { orderId, jobId: job.id });

  try {
    await SMSService.sendModification(orderId, changes);
    return { orderId, status: 'sent' };
  } catch (error) {
    logger.error('SMS modification failed', { orderId, error });
    throw error;
  }
});

smsQueue.process('send-cancellation', async (job) => {
  const { orderId, reason } = job.data;

  logger.info('Sending cancellation SMS', { orderId, jobId: job.id });

  try {
    await SMSService.sendCancellation(orderId, reason);
    return { orderId, status: 'sent' };
  } catch (error) {
    logger.error('SMS cancellation failed', { orderId, error });
    throw error;
  }
});

// Error handlers
orderQueue.on('failed', (job, err) => {
  logger.error('Order queue job failed', {
    jobId: job.id,
    data: job.data,
    error: err.message,
  });
});

printQueue.on('failed', (job, err) => {
  logger.error('Print queue job failed', {
    jobId: job.id,
    data: job.data,
    error: err.message,
    attempts: job.attemptsMade,
  });
});

smsQueue.on('failed', (job, err) => {
  logger.error('SMS queue job failed', {
    jobId: job.id,
    data: job.data,
    error: err.message,
  });
});

logger.info('Bull queues initialized');
