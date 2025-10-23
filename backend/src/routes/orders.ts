import { Router, Request, Response } from 'express';
import { z } from 'zod';
import Order from '../models/Order';
import Shop from '../models/Shop';
import { orderQueue, printQueue, smsQueue } from '../queues';
import { validateRequest } from '../middleware/validation';
import { authMiddleware } from '../middleware/auth';
import logger from '../utils/logger';
import { io } from '../index';

const router = Router();

// Validation schemas
const createOrderSchema = z.object({
  shopId: z.string(),
  customerName: z.string().min(1),
  customerPhone: z.string().regex(/^0[127]\d{8,9}$/),
  orderType: z.enum(['delivery', 'collection']),
  items: z.array(
    z.object({
      menuItemId: z.string().optional(),
      name: z.string(),
      size: z.string().optional(),
      quantity: z.number().min(1),
      price: z.number().min(0),
      specialInstructions: z.string().optional(),
    })
  ),
  total: z.number().min(0),
  specialInstructions: z.string().optional(),
  address: z
    .object({
      line1: z.string().optional(),
      line2: z.string().optional(),
      city: z.string().optional(),
      postcode: z.string().optional(),
    })
    .optional(),
});

const calculateTotalSchema = z.object({
  items: z.array(
    z.object({
      name: z.string(),
      size: z.string().optional(),
      quantity: z.number().min(1),
      price: z.number().min(0),
    })
  ),
  shopId: z.string(),
  orderType: z.enum(['delivery', 'collection']),
});

// POST /api/orders - Create new order
router.post('/', validateRequest(createOrderSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const orderData = req.body;

    // Verify shop exists
    const shop = await Shop.findById(orderData.shopId);
    if (!shop) {
      res.status(404).json({
        success: false,
        message: 'Shop not found',
      });
      return;
    }

    if (!shop.settings.acceptingOrders) {
      res.status(400).json({
        success: false,
        message: 'Shop is not currently accepting orders',
      });
      return;
    }

    // Calculate estimated time
    const now = new Date();
    const estimatedMinutes =
      orderData.orderType === 'delivery'
        ? shop.settings.estimatedDeliveryTime
        : shop.settings.estimatedCollectionTime;
    const estimatedTime = new Date(now.getTime() + estimatedMinutes * 60000);

    // Create order
    const order = new Order({
      ...orderData,
      estimatedTime,
      status: 'pending',
    });

    await order.save();

    logger.info('Order created', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      shopId: shop._id,
      total: order.total,
    });

    // Queue async tasks
    await orderQueue.add('process-order', { orderId: order._id });
    await printQueue.add('print-order', { orderId: order._id });
    await smsQueue.add('send-confirmation', { orderId: order._id });

    // Emit real-time socket event for new order
    const populatedOrder = await Order.findById(order._id).populate('shopId', 'name phone');
    io.to(`shop:${shop._id}`).emit('order:created', populatedOrder);
    logger.info('Socket event emitted', { event: 'order:created', orderId: order._id });

    res.status(201).json({
      success: true,
      order: {
        id: order._id,
        orderNumber: order.orderNumber,
        estimatedTime: order.estimatedTime,
      },
    });
  } catch (error) {
    logger.error('Order creation error', { error });
    res.status(500).json({
      success: false,
      message: 'Failed to create order',
    });
  }
});

// POST /api/orders/calculate - Calculate order total
router.post(
  '/calculate',
  validateRequest(calculateTotalSchema),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { items, shopId, orderType } = req.body;

      const shop = await Shop.findById(shopId);
      if (!shop) {
        res.status(404).json({
          success: false,
          message: 'Shop not found',
        });
        return;
      }

      // Calculate subtotal
      let subtotal = items.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0);

      let discount = 0;
      let dealApplied = null;
      let freeGarlicBread = false;

      // Apply deals
      const today = new Date().getDay(); // 0 = Sunday, 2 = Tuesday

      // Tuesday 2-for-1 on pizzas
      if (today === 2) {
        const pizzas = items.filter((item: any) => item.name.toLowerCase().includes('pizza'));
        if (pizzas.length >= 2) {
          // Sort by price and discount the cheapest
          const sortedPizzas = pizzas.sort((a: any, b: any) => a.price - b.price);
          discount += sortedPizzas[0].price * sortedPizzas[0].quantity;
          dealApplied = 'Tuesday 2-for-1 Pizza';
        }
      }

      // Free garlic bread over £25
      if (subtotal >= 25) {
        freeGarlicBread = true;
        // Note: This is just a flag, not applied to price
      }

      // Collection discount (10%)
      if (orderType === 'collection') {
        discount += subtotal * 0.1;
        dealApplied = dealApplied ? `${dealApplied} + Collection Discount` : '10% Collection Discount';
      }

      // Delivery fee
      const deliveryFee = orderType === 'delivery' ? shop.settings.deliveryFee : 0;

      const total = subtotal - discount + deliveryFee;

      res.json({
        subtotal: parseFloat(subtotal.toFixed(2)),
        discount: parseFloat(discount.toFixed(2)),
        deliveryFee: parseFloat(deliveryFee.toFixed(2)),
        total: parseFloat(total.toFixed(2)),
        freeGarlicBread,
        dealApplied,
      });
    } catch (error) {
      logger.error('Total calculation error', { error });
      res.status(500).json({
        success: false,
        message: 'Failed to calculate total',
      });
    }
  }
);

// GET /api/orders/:id - Get order by ID
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const order = await Order.findById(req.params.id).populate('shopId', 'name phone');

    if (!order) {
      res.status(404).json({
        success: false,
        message: 'Order not found',
      });
      return;
    }

    res.json({
      success: true,
      order,
    });
  } catch (error) {
    logger.error('Order fetch error', { error, orderId: req.params.id });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order',
    });
  }
});

// GET /api/orders - List orders with filters
router.get('/', authMiddleware, async (req: any, res: Response): Promise<void> => {
  try {
    const { shopId, status, date, limit = 50 } = req.query;

    const filter: any = {};

    // If shop owner (not super admin), filter by their shop only
    if (!req.isSuperAdmin && req.shop) {
      filter.shopId = req.shop._id;
    } else if (shopId) {
      // Super admin can filter by specific shop if desired
      filter.shopId = shopId;
    }

    if (status) {
      filter.status = status;
    }

    if (date) {
      const startOfDay = new Date(date as string);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date as string);
      endOfDay.setHours(23, 59, 59, 999);

      filter.createdAt = {
        $gte: startOfDay,
        $lte: endOfDay,
      };
    }

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .populate('shopId', 'name phone');

    res.json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    logger.error('Orders list error', { error });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders',
    });
  }
});

// PATCH /api/orders/:id - Update order status
router.patch('/:id', authMiddleware, async (req: any, res: Response): Promise<void> => {
  try {
    const { status } = req.body;

    const validStatuses = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled'];

    if (!status || !validStatuses.includes(status)) {
      res.status(400).json({
        success: false,
        message: 'Invalid status',
      });
      return;
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404).json({
        success: false,
        message: 'Order not found',
      });
      return;
    }

    // Shop owners can only update their own shop's orders
    if (!req.isSuperAdmin && req.shop && order.shopId.toString() !== req.shop._id.toString()) {
      res.status(403).json({
        success: false,
        message: 'Access denied',
      });
      return;
    }

    order.status = status;
    await order.save();

    // Queue status update SMS
    await smsQueue.add('send-status-update', {
      orderId: order._id,
      status,
    });

    // Emit real-time socket event for status update
    const populatedOrder = await Order.findById(order._id).populate('shopId', 'name phone');
    io.to(`shop:${order.shopId}`).emit('order:updated', populatedOrder);
    logger.info('Socket event emitted', { event: 'order:updated', orderId: order._id, status });

    logger.info('Order status updated', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      status,
    });

    res.json({
      success: true,
      order: populatedOrder,
    });
  } catch (error) {
    logger.error('Order update error', { error, orderId: req.params.id });
    res.status(500).json({
      success: false,
      message: 'Failed to update order',
    });
  }
});

// POST /api/orders/:id/cancel - Cancel order
router.post('/:id/cancel', authMiddleware, async (req: any, res: Response): Promise<void> => {
  try {
    const { reason } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404).json({
        success: false,
        message: 'Order not found',
      });
      return;
    }

    // Shop owners can only cancel their own shop's orders
    if (!req.isSuperAdmin && req.shop && order.shopId.toString() !== req.shop._id.toString()) {
      res.status(403).json({
        success: false,
        message: 'Access denied',
      });
      return;
    }

    order.status = 'cancelled';
    if (reason) {
      order.specialInstructions = order.specialInstructions
        ? `${order.specialInstructions}\n\nCancellation reason: ${reason}`
        : `Cancellation reason: ${reason}`;
    }

    await order.save();

    // Queue cancellation SMS
    await smsQueue.add('send-cancellation', {
      orderId: order._id,
      reason,
    });

    logger.info('Order cancelled', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      reason,
    });

    res.json({
      success: true,
      order,
    });
  } catch (error) {
    logger.error('Order cancellation error', { error, orderId: req.params.id });
    res.status(500).json({
      success: false,
      message: 'Failed to cancel order',
    });
  }
});

export default router;
