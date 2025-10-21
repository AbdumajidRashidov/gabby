import net from 'net';
import { IOrder } from '../models/Order';
import { PrinterConfig } from '../types';
import logger from '../utils/logger';

// ESC/POS Commands
const ESC = '\x1b';
const GS = '\x1d';

const COMMANDS = {
  INIT: `${ESC}@`,
  CENTER_ALIGN: `${ESC}a\x01`,
  LEFT_ALIGN: `${ESC}a\x00`,
  DOUBLE_SIZE: `${GS}!\x11`,
  NORMAL_SIZE: `${GS}!\x00`,
  BOLD_ON: `${ESC}E\x01`,
  BOLD_OFF: `${ESC}E\x00`,
  CUT_PAPER: `${GS}V\x00`,
  LINE_FEED: '\n',
};

export class PrinterService {
  /**
   * Print order receipt to ESC/POS printer
   */
  static async printOrder(order: IOrder & { shopId: any }, printerConfig: PrinterConfig): Promise<void> {
    if (printerConfig.type !== 'network' || !printerConfig.host || !printerConfig.port) {
      throw new Error('Network printer configuration required');
    }

    return new Promise((resolve, reject) => {
      const socket = new net.Socket();
      const timeout = setTimeout(() => {
        socket.destroy();
        reject(new Error('Printer connection timeout'));
      }, 5000);

      socket.connect(printerConfig.port!, printerConfig.host!, () => {
        clearTimeout(timeout);

        try {
          const receipt = this.generateReceipt(order);
          socket.write(receipt, 'binary');
          socket.end();

          logger.info('Receipt printed', {
            orderNumber: order.orderNumber,
            printer: `${printerConfig.host}:${printerConfig.port}`,
          });

          resolve();
        } catch (error) {
          socket.destroy();
          reject(error);
        }
      });

      socket.on('error', (error) => {
        clearTimeout(timeout);
        logger.error('Printer error', { error, orderNumber: order.orderNumber });
        reject(error);
      });

      socket.on('close', () => {
        clearTimeout(timeout);
      });
    });
  }

  /**
   * Generate ESC/POS receipt content
   */
  private static generateReceipt(order: IOrder & { shopId: any }): string {
    const lines: string[] = [];

    // Initialize printer
    lines.push(COMMANDS.INIT);

    // Header
    lines.push(COMMANDS.CENTER_ALIGN);
    lines.push(COMMANDS.DOUBLE_SIZE);
    lines.push(`ORDER #${order.orderNumber}`);
    lines.push(COMMANDS.NORMAL_SIZE);
    lines.push(COMMANDS.LINE_FEED);

    // Shop name
    if (order.shopId?.name) {
      lines.push(order.shopId.name);
      lines.push(COMMANDS.LINE_FEED);
    }

    // Order type
    lines.push(COMMANDS.BOLD_ON);
    lines.push(order.orderType.toUpperCase());
    lines.push(COMMANDS.BOLD_OFF);
    lines.push(COMMANDS.LINE_FEED);
    lines.push(COMMANDS.LINE_FEED);

    // Customer details
    lines.push(COMMANDS.LEFT_ALIGN);
    lines.push(`Customer: ${order.customerName}`);
    lines.push(COMMANDS.LINE_FEED);
    lines.push(`Phone: ${order.customerPhone}`);
    lines.push(COMMANDS.LINE_FEED);

    // Address for delivery
    if (order.orderType === 'delivery' && order.address) {
      if (order.address.line1) {
        lines.push(`Address: ${order.address.line1}`);
        lines.push(COMMANDS.LINE_FEED);
      }
      if (order.address.line2) {
        lines.push(`         ${order.address.line2}`);
        lines.push(COMMANDS.LINE_FEED);
      }
      if (order.address.city) {
        lines.push(`         ${order.address.city}`);
        lines.push(COMMANDS.LINE_FEED);
      }
      if (order.address.postcode) {
        lines.push(`         ${order.address.postcode}`);
        lines.push(COMMANDS.LINE_FEED);
      }
    }

    lines.push(COMMANDS.LINE_FEED);
    lines.push('--------------------------------');
    lines.push(COMMANDS.LINE_FEED);

    // Items
    lines.push(COMMANDS.BOLD_ON);
    lines.push('ITEMS:');
    lines.push(COMMANDS.BOLD_OFF);
    lines.push(COMMANDS.LINE_FEED);

    order.items.forEach((item) => {
      const qty = item.quantity;
      const name = item.name;
      const size = item.size ? ` (${item.size})` : '';
      const price = item.price.toFixed(2);

      lines.push(`${qty}x ${name}${size}`);
      lines.push(COMMANDS.LINE_FEED);
      lines.push(`    £${price}`);
      lines.push(COMMANDS.LINE_FEED);

      if (item.specialInstructions) {
        lines.push(`    Note: ${item.specialInstructions}`);
        lines.push(COMMANDS.LINE_FEED);
      }
    });

    lines.push(COMMANDS.LINE_FEED);

    // Special instructions
    if (order.specialInstructions) {
      lines.push(COMMANDS.BOLD_ON);
      lines.push('SPECIAL INSTRUCTIONS:');
      lines.push(COMMANDS.BOLD_OFF);
      lines.push(COMMANDS.LINE_FEED);
      lines.push(order.specialInstructions);
      lines.push(COMMANDS.LINE_FEED);
      lines.push(COMMANDS.LINE_FEED);
    }

    // Total
    lines.push('--------------------------------');
    lines.push(COMMANDS.LINE_FEED);
    lines.push(COMMANDS.BOLD_ON);
    lines.push(COMMANDS.DOUBLE_SIZE);
    lines.push(`TOTAL: £${order.total.toFixed(2)}`);
    lines.push(COMMANDS.NORMAL_SIZE);
    lines.push(COMMANDS.BOLD_OFF);
    lines.push(COMMANDS.LINE_FEED);
    lines.push(COMMANDS.LINE_FEED);

    // Timestamp and estimated time
    lines.push(COMMANDS.CENTER_ALIGN);
    lines.push(`Ordered: ${new Date(order.createdAt).toLocaleTimeString('en-GB')}`);
    lines.push(COMMANDS.LINE_FEED);

    if (order.estimatedTime) {
      const estTime = new Date(order.estimatedTime).toLocaleTimeString('en-GB');
      lines.push(`Ready by: ${estTime}`);
      lines.push(COMMANDS.LINE_FEED);
    }

    lines.push(COMMANDS.LINE_FEED);
    lines.push(COMMANDS.LINE_FEED);
    lines.push(COMMANDS.LINE_FEED);

    // Cut paper
    lines.push(COMMANDS.CUT_PAPER);

    return lines.join('');
  }
}
