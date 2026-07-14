import Order from '../models/Order';
import Shop from '../models/Shop';
import logger from '../utils/logger';
import { getTelnyxSMSProvider } from '../providers/telnyx';

export class SMSService {
  /**
   * Send order confirmation to customer
   */
  static async sendOrderConfirmation(orderId: string): Promise<void> {
    try {
      const order = await Order.findById(orderId).populate('shopId');
      if (!order) {
        // Non-recoverable error - order doesn't exist
        const error = new Error('Order not found');
        (error as any).isRecoverable = false;
        throw error;
      }

      const shop = order.shopId as any;
      const orderType = order.orderType === 'delivery' ? 'delivery' : 'collection';
      const estimatedTime = order.estimatedTime
        ? new Date(order.estimatedTime).toLocaleTimeString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
          })
        : 'soon';

      const message = `${shop.name}: Your order #${order.orderNumber} has been received! Total: £${order.total.toFixed(
        2
      )}. Estimated ${orderType} time: ${estimatedTime}`;

      const smsProvider = getTelnyxSMSProvider();
      const result = await smsProvider.sendSMS({
        from: shop.phone,
        to: order.customerPhone,
        text: message,
      });

      if (!result.success) {
        throw new Error(result.error || 'Failed to send SMS');
      }

      logger.info('Order confirmation SMS sent via Telnyx', {
        orderId,
        orderNumber: order.orderNumber,
        to: order.customerPhone,
        messageId: result.messageId,
      });
    } catch (error: any) {
      logger.error('Failed to send order confirmation SMS', { orderId, error: error.message });

      // Check if error is recoverable (network issues, rate limits, etc.)
      const isRecoverable =
        error.isRecoverable !== false && // Not explicitly marked non-recoverable
        (error.code === 'ECONNREFUSED' ||
         error.code === 'ETIMEDOUT' ||
         error.status === 429 || // Rate limit
         error.status >= 500); // Server errors

      if (!isRecoverable) {
        logger.warn('SMS error is non-recoverable, will not retry', {
          orderId,
          errorCode: error.code,
          errorStatus: error.status,
        });
      }

      // Mark error as non-recoverable so queue doesn't retry
      error.isRecoverable = isRecoverable;
      throw error;
    }
  }

  /**
   * Send notification to shop owner
   */
  static async sendShopNotification(orderId: string): Promise<void> {
    try {
      const order = await Order.findById(orderId).populate('shopId');
      if (!order) {
        throw new Error('Order not found');
      }

      const shop = order.shopId as any;
      const orderType = order.orderType.toUpperCase();

      const message = `🔔 NEW ORDER #${order.orderNumber} - ${orderType}\nCustomer: ${order.customerName}\nTotal: £${order.total.toFixed(
        2
      )}`;

      if (shop.ownerMobile && process.env.TELNYX_PHONE_NUMBER) {
        const smsProvider = getTelnyxSMSProvider();
        const result = await smsProvider.sendSMS({
          from: process.env.TELNYX_PHONE_NUMBER,
          to: shop.ownerMobile,
          text: message,
        });

        if (result.success) {
          logger.info('Shop notification SMS sent via Telnyx', {
            orderId,
            orderNumber: order.orderNumber,
            to: shop.ownerMobile,
            messageId: result.messageId,
          });
        }
      }
    } catch (error) {
      // Don't throw - shop notification is not critical
      logger.error('Failed to send shop notification SMS', { orderId, error });
    }
  }

  /**
   * Send status update to customer
   */
  static async sendStatusUpdate(orderId: string, status: string): Promise<void> {
    try {
      const order = await Order.findById(orderId).populate('shopId');
      if (!order) {
        throw new Error('Order not found');
      }

      const shop = order.shopId as any;
      let message = '';

      switch (status) {
        case 'confirmed':
          message = `${shop.name}: Your order #${order.orderNumber} has been confirmed and is being prepared.`;
          break;
        case 'preparing':
          message = `${shop.name}: Your order #${order.orderNumber} is being prepared.`;
          break;
        case 'ready':
          if (order.orderType === 'collection') {
            message = `${shop.name}: Your order #${order.orderNumber} is ready for collection!`;
          } else {
            message = `${shop.name}: Your order #${order.orderNumber} is ready and will be delivered soon.`;
          }
          break;
        case 'out_for_delivery':
          message = `${shop.name}: Your order #${order.orderNumber} is out for delivery!`;
          break;
        case 'delivered':
          message = `${shop.name}: Your order #${order.orderNumber} has been delivered. Enjoy!`;
          break;
        default:
          return;
      }

      const smsProvider = getTelnyxSMSProvider();
      const result = await smsProvider.sendSMS({
        from: shop.phone,
        to: order.customerPhone,
        text: message,
      });

      if (!result.success) {
        throw new Error(result.error || 'Failed to send SMS');
      }

      logger.info('Status update SMS sent via Telnyx', {
        orderId,
        orderNumber: order.orderNumber,
        status,
        to: order.customerPhone,
        messageId: result.messageId,
      });
    } catch (error) {
      logger.error('Failed to send status update SMS', { orderId, status, error });
      throw error;
    }
  }

  /**
   * Send order modification notification to customer
   */
  static async sendModification(orderId: string, changes?: string): Promise<void> {
    try {
      const order = await Order.findById(orderId).populate('shopId');
      if (!order) {
        throw new Error('Order not found');
      }

      const shop = order.shopId as any;
      let message = `${shop.name}: Your order #${order.orderNumber} has been updated.`;

      if (changes) {
        message += ` ${changes}.`;
      }

      message += ` New total: £${order.total.toFixed(2)}.`;

      const smsProvider = getTelnyxSMSProvider();
      const result = await smsProvider.sendSMS({
        from: shop.phone,
        to: order.customerPhone,
        text: message,
      });

      if (!result.success) {
        throw new Error(result.error || 'Failed to send SMS');
      }

      logger.info('Modification SMS sent via Telnyx', {
        orderId,
        orderNumber: order.orderNumber,
        to: order.customerPhone,
        messageId: result.messageId,
      });
    } catch (error) {
      logger.error('Failed to send modification SMS', { orderId, error });
      throw error;
    }
  }

  /**
   * Send cancellation notification
   */
  static async sendCancellation(orderId: string, reason?: string): Promise<void> {
    try {
      const order = await Order.findById(orderId).populate('shopId');
      if (!order) {
        throw new Error('Order not found');
      }

      const shop = order.shopId as any;
      let message = `${shop.name}: Your order #${order.orderNumber} has been cancelled.`;

      if (reason) {
        message += ` Reason: ${reason}`;
      }

      message += ` Please call ${shop.phone} for more information.`;

      const smsProvider = getTelnyxSMSProvider();
      const result = await smsProvider.sendSMS({
        from: shop.phone,
        to: order.customerPhone,
        text: message,
      });

      if (!result.success) {
        throw new Error(result.error || 'Failed to send SMS');
      }

      logger.info('Cancellation SMS sent via Telnyx', {
        orderId,
        orderNumber: order.orderNumber,
        to: order.customerPhone,
        messageId: result.messageId,
      });
    } catch (error) {
      logger.error('Failed to send cancellation SMS', { orderId, error });
      throw error;
    }
  }
}
