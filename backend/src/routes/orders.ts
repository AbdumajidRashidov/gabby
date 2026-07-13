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
  // Accept both UK formats: 07912345678 OR +447912345678
  customerPhone: z.string().regex(/^(0[1-9]\d{8,9}|\+44[1-9]\d{9,10})$/, 'Invalid phone number format'),
  orderType: z.enum(['delivery', 'collection']),
  items: z.array(
    z.object({
      menuItemId: z.string().optional(),
      name: z.string(),
      size: z.string().optional(),
      quantity: z.number().min(1),
      price: z.number().min(0),
      specialInstructions: z.string().nullable().optional(),
    })
  ),
  total: z.number().min(0),
  subtotal: z.number().min(0).optional(),
  discount: z.number().min(0).optional(),
  discountApplied: z.string().nullable().optional(),
  deliveryFee: z.number().min(0).optional(),
  specialInstructions: z.string().nullable().optional(),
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

    let savedOrder;
    try {
      savedOrder = await order.save();

      logger.info('Order created', {
        orderId: savedOrder._id,
        orderNumber: savedOrder.orderNumber,
        shopId: shop._id,
        total: savedOrder.total,
      });
    } catch (saveError: unknown) {
      const errorMessage = saveError instanceof Error ? saveError.message : 'Unknown error';
      logger.error('Failed to save order to database', { error: errorMessage, stack: saveError instanceof Error ? saveError.stack : undefined });
      res.status(500).json({
        success: false,
        message: 'Failed to create order',
      });
      return;
    }

    // Queue async tasks with error handling
    // If any critical task fails, we'll log but still return success since order is saved
    try {
      await Promise.all([
        orderQueue.add('process-order', { orderId: savedOrder._id }),
        printQueue.add('print-order', { orderId: savedOrder._id }),
        smsQueue.add('send-confirmation', { orderId: savedOrder._id }),
      ]);
      logger.info('Order queued for processing', { orderId: savedOrder._id });
    } catch (queueError: unknown) {
      // Log error but don't fail the request - queues have retry logic
      const errorMessage = queueError instanceof Error ? queueError.message : 'Unknown error';
      logger.error('Failed to queue order tasks', {
        orderId: savedOrder._id,
        error: errorMessage,
      });
      // Order is still saved, tasks will be retried
    }

    // Emit real-time socket event for new order
    try {
      const populatedOrder = await Order.findById(savedOrder._id).populate('shopId', 'name phone');
      io.to(`shop:${shop._id}`).emit('order:created', populatedOrder);
      logger.info('Socket event emitted', { event: 'order:created', orderId: savedOrder._id });
    } catch (socketError: unknown) {
      // Non-critical error, just log it
      const errorMessage = socketError instanceof Error ? socketError.message : 'Unknown error';
      logger.error('Failed to emit socket event', {
        orderId: savedOrder._id,
        error: errorMessage,
      });
    }

    res.status(201).json({
      success: true,
      order: {
        id: savedOrder._id,
        orderNumber: savedOrder.orderNumber,
        estimatedTime: savedOrder.estimatedTime,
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
      let dealApplied: string[] = [];
      let freeGarlicBread = false;

      // Apply configurable discounts from shop settings
      const today = new Date().getDay(); // 0 = Sunday, 1 = Monday, etc.
      const enabledDiscounts = shop.discounts?.filter(d => d.enabled) || [];

      for (const discountRule of enabledDiscounts) {
        // Check if conditions match
        const conditions = discountRule.conditions || {};

        // Check order type condition
        if (conditions.orderType && conditions.orderType !== orderType) {
          continue;
        }

        // Check minimum subtotal condition
        if (conditions.minSubtotal && subtotal < conditions.minSubtotal) {
          continue;
        }

        // Check day of week condition
        if (conditions.daysOfWeek && conditions.daysOfWeek.length > 0) {
          if (!conditions.daysOfWeek.includes(today)) {
            continue;
          }
        }

        // Apply discount based on type
        if (discountRule.type === 'percentage') {
          // Percentage discount
          let discountAmount = 0;

          if (conditions.category || conditions.itemNameContains) {
            // Apply to specific items
            const matchingItems = items.filter((item: any) => {
              const categoryMatch = !conditions.category || item.category === conditions.category;
              const nameMatch = !conditions.itemNameContains ||
                item.name.toLowerCase().includes(conditions.itemNameContains.toLowerCase());
              return categoryMatch && nameMatch;
            });

            const matchingSubtotal = matchingItems.reduce((sum: number, item: any) =>
              sum + item.price * item.quantity, 0);
            discountAmount = matchingSubtotal * (discountRule.value / 100);
          } else {
            // Apply to entire order
            discountAmount = subtotal * (discountRule.value / 100);
          }

          discount += discountAmount;
          dealApplied.push(discountRule.name);

        } else if (discountRule.type === 'fixed_amount') {
          // Fixed amount discount
          discount += discountRule.value;
          dealApplied.push(discountRule.name);

        } else if (discountRule.type === 'buy_x_get_y' && discountRule.buyXGetY) {
          // Buy X get Y discount (e.g., 2-for-1)
          const { buyQuantity, getQuantity, itemNameContains } = discountRule.buyXGetY;

          const matchingItems = items.filter((item: any) => {
            if (!itemNameContains) return true;
            return item.name.toLowerCase().includes(itemNameContains.toLowerCase());
          });

          const totalMatchingQty = matchingItems.reduce((sum: number, item: any) =>
            sum + item.quantity, 0);

          // Calculate how many free items customer gets
          const setsEarned = Math.floor(totalMatchingQty / buyQuantity);
          const freeItems = setsEarned * getQuantity;

          if (freeItems > 0) {
            // Sort matching items by price and discount the cheapest ones
            const sortedItems = [...matchingItems].sort((a: any, b: any) => a.price - b.price);
            let remainingFreeItems = freeItems;

            for (const item of sortedItems) {
              if (remainingFreeItems <= 0) break;
              const itemsToDiscount = Math.min(remainingFreeItems, item.quantity);
              discount += item.price * itemsToDiscount;
              remainingFreeItems -= itemsToDiscount;
            }

            dealApplied.push(discountRule.name);
          }
        }

        // Check for free garlic bread flag (special case)
        if (discountRule.name.toLowerCase().includes('free garlic bread')) {
          freeGarlicBread = true;
        }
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
        dealApplied: dealApplied.length > 0 ? dealApplied.join(' + ') : null,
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
router.get('/:id', authMiddleware, async (req: any, res: Response): Promise<void> => {
  try {
    const order = await Order.findById(req.params.id).populate('shopId', 'name phone');

    if (!order) {
      res.status(404).json({
        success: false,
        message: 'Order not found',
      });
      return;
    }

    // Shop owners can only view orders from their own shop
    if (!req.isSuperAdmin && req.shop && order.shopId._id.toString() !== req.shop._id.toString()) {
      res.status(403).json({
        success: false,
        message: 'Access denied',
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

// GET /api/orders - List orders with filters and pagination
router.get('/', authMiddleware, async (req: any, res: Response): Promise<void> => {
  try {
    const {
      shopId,
      status,
      date,
      search,
      limit = 50,
      page = 1,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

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

    // Search filter - search by customer name, phone, or order number
    if (search) {
      const searchStr = search as string;
      const searchNum = Number(searchStr);

      // If search is a number, prioritize exact order number match
      if (!isNaN(searchNum) && searchNum > 0) {
        filter.$or = [
          { orderNumber: searchNum },
          { customerName: { $regex: searchStr, $options: 'i' } },
          { customerPhone: { $regex: searchStr, $options: 'i' } },
        ];
      } else {
        // For text search, use text index for better performance
        // Note: MongoDB text search is case-insensitive by default
        filter.$text = { $search: searchStr };
      }
    }

    // Pagination
    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(100, Math.max(1, Number(limit))); // Max 100 per page
    const skip = (pageNum - 1) * limitNum;

    // Sorting
    const sortField = ['createdAt', 'orderNumber', 'total', 'status'].includes(sortBy as string)
      ? sortBy
      : 'createdAt';
    const sortDir = sortOrder === 'asc' ? 1 : -1;

    // Get total count for pagination metadata
    const totalCount = await Order.countDocuments(filter);

    // Fetch orders with pagination
    const orders = await Order.find(filter)
      .sort({ [sortField as string]: sortDir })
      .skip(skip)
      .limit(limitNum)
      .populate('shopId', 'name phone');

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / limitNum);
    const hasNextPage = pageNum < totalPages;
    const hasPrevPage = pageNum > 1;

    res.json({
      success: true,
      orders,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalCount,
        limit: limitNum,
        hasNextPage,
        hasPrevPage,
      },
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
    await order.save({ validateModifiedOnly: true });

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

// PUT /api/orders/:id/modify - Modify order items/details
router.put('/:id/modify', authMiddleware, async (req: any, res: Response): Promise<void> => {
  try {
    const { items, specialInstructions, address } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404).json({
        success: false,
        message: 'Order not found',
      });
      return;
    }

    // Shop owners can only modify their own shop's orders
    if (!req.isSuperAdmin && req.shop && order.shopId.toString() !== req.shop._id.toString()) {
      res.status(403).json({
        success: false,
        message: 'Access denied',
      });
      return;
    }

    // Prevent modification of completed or cancelled orders
    if (order.status === 'delivered') {
      res.status(400).json({
        success: false,
        message: 'Cannot modify an order that has already been delivered',
      });
      return;
    }

    if (order.status === 'cancelled') {
      res.status(400).json({
        success: false,
        message: 'Cannot modify a cancelled order',
      });
      return;
    }

    // For orders already preparing or beyond, only allow special instructions changes
    if (['preparing', 'ready', 'out_for_delivery'].includes(order.status)) {
      if (items) {
        res.status(400).json({
          success: false,
          message: `Cannot modify items for orders that are ${order.status}. The order is already being prepared. You can only update special instructions or cancel the order.`,
        });
        return;
      }
    }

    // Check modification time window (within 5 minutes for pending/confirmed)
    const orderAge = Date.now() - new Date(order.createdAt).getTime();
    const fiveMinutes = 5 * 60 * 1000;

    if (!req.isSuperAdmin && orderAge > fiveMinutes && !['pending', 'confirmed'].includes(order.status)) {
      res.status(400).json({
        success: false,
        message: 'Orders can only be modified within 5 minutes of placement or while pending/confirmed. Please contact the shop for assistance.',
      });
      return;
    }

    const previousItemsCount = order.items.length;
    const previousTotal = order.total;

    // Update items if provided
    if (items && items.length > 0) {
      // Validate items have required fields
      for (const item of items) {
        if (!item.name || !item.quantity || item.quantity < 1 || item.price === undefined) {
          res.status(400).json({
            success: false,
            message: 'Each item must have name, quantity (min 1), and price',
          });
          return;
        }
      }

      order.items = items;

      // Recalculate total
      const shop = await Shop.findById(order.shopId);
      if (shop) {
        try {
          const calculationResponse = await fetch(`${process.env.BACKEND_URL || 'http://localhost:3000'}/api/orders/calculate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              items: order.items,
              shopId: order.shopId,
              orderType: order.orderType,
            }),
          });

          if (calculationResponse.ok) {
            const calculation = await calculationResponse.json() as { total: number };
            order.total = calculation.total;
          } else {
            // Fallback: manual calculation
            order.total = order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            if (order.orderType === 'delivery') {
              order.total += shop.settings.deliveryFee;
            }
          }
        } catch (calcError) {
          logger.warn('Failed to recalculate total via API, using manual calculation', { error: calcError });
          // Fallback calculation
          order.total = order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
          if (order.orderType === 'delivery') {
            order.total += shop.settings.deliveryFee;
          }
        }
      }
    }

    // Update special instructions if provided
    if (specialInstructions !== undefined) {
      order.specialInstructions = specialInstructions;
    }

    // Update address if provided (delivery orders only)
    if (address && order.orderType === 'delivery') {
      order.address = {
        ...order.address,
        ...address,
      };
    }

    await order.save({ validateModifiedOnly: true });

    // Queue SMS notification about modification
    const changesSummary = [];
    if (items) {
      changesSummary.push(`Items updated from ${previousItemsCount} to ${items.length}`);
      if (previousTotal !== order.total) {
        changesSummary.push(`Total changed from £${previousTotal.toFixed(2)} to £${order.total.toFixed(2)}`);
      }
    }
    if (specialInstructions !== undefined) {
      changesSummary.push('Special instructions updated');
    }
    if (address) {
      changesSummary.push('Delivery address updated');
    }

    // Queue SMS notification (non-blocking)
    try {
      await smsQueue.add('send-modification', {
        orderId: order._id,
        changes: changesSummary.join(', '),
      });
    } catch (smsError) {
      logger.warn('Failed to queue SMS notification', { error: smsError });
    }

    // Emit real-time socket event for modification
    let populatedOrder;
    try {
      populatedOrder = await Order.findById(order._id).populate('shopId', 'name phone');
      io.to(`shop:${order.shopId}`).emit('order:modified', populatedOrder);
    } catch (socketError) {
      logger.warn('Failed to emit socket event', { error: socketError });
      populatedOrder = order; // Fallback to unpopulated order
    }

    logger.info('Order modified', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      previousTotal,
      newTotal: order.total,
      changes: changesSummary,
      modifiedBy: req.isSuperAdmin ? 'super_admin' : 'shop_owner',
    });

    res.json({
      success: true,
      order: populatedOrder,
      changes: changesSummary,
    });
  } catch (error: any) {
    logger.error('Order modification error', { 
      error: error.message, 
      stack: error.stack,
      orderId: req.params.id,
      body: req.body
    });
    res.status(500).json({
      success: false,
      message: 'Failed to modify order',
      error: error.message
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

    // Prevent cancellation of already completed or cancelled orders
    if (order.status === 'delivered') {
      res.status(400).json({
        success: false,
        message: 'Cannot cancel an order that has already been delivered',
      });
      return;
    }

    if (order.status === 'cancelled') {
      res.status(400).json({
        success: false,
        message: 'Order is already cancelled',
      });
      return;
    }

    // For delivery orders that are out for delivery, apply stricter rules
    if (order.orderType === 'delivery' && order.status === 'out_for_delivery') {
      // Only super admin can cancel orders that are out for delivery
      if (!req.isSuperAdmin) {
        res.status(400).json({
          success: false,
          message: 'Cannot cancel delivery orders that are already out for delivery. Please contact the driver or super admin.',
        });
        return;
      }

      // Require a reason for cancelling delivery orders out for delivery
      if (!reason || reason.trim().length < 10) {
        res.status(400).json({
          success: false,
          message: 'A detailed reason (minimum 10 characters) is required to cancel an order out for delivery',
        });
        return;
      }
    }

    // Check cancellation time window (within 5 minutes of order creation for customer-facing cancellations)
    // This is a business rule to prevent abuse - shop owners/admins can override
    const orderAge = Date.now() - new Date(order.createdAt).getTime();
    const fiveMinutes = 5 * 60 * 1000;

    if (!req.isSuperAdmin && orderAge > fiveMinutes && order.status !== 'pending') {
      res.status(400).json({
        success: false,
        message: 'Orders can only be cancelled within 5 minutes of placement or while in pending status. Please contact the shop for assistance.',
      });
      return;
    }

    const previousStatus = order.status;
    order.status = 'cancelled';
    if (reason) {
      order.specialInstructions = order.specialInstructions
        ? `${order.specialInstructions}\n\nCancellation reason: ${reason}`
        : `Cancellation reason: ${reason}`;
    }

    await order.save({ validateModifiedOnly: true });

    // Queue cancellation SMS
    await smsQueue.add('send-cancellation', {
      orderId: order._id,
      reason,
    });

    // Emit real-time socket event for cancellation
    const populatedOrder = await Order.findById(order._id).populate('shopId', 'name phone');
    io.to(`shop:${order.shopId}`).emit('order:cancelled', populatedOrder);

    logger.info('Order cancelled', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      previousStatus,
      orderType: order.orderType,
      reason,
      cancelledBy: req.isSuperAdmin ? 'super_admin' : 'shop_owner',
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
