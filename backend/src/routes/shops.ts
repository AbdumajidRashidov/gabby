import { Router, Request, Response } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import Shop from '../models/Shop';
import { validateRequest } from '../middleware/validation';
import { authMiddleware } from '../middleware/auth';
import logger from '../utils/logger';
import { AuthenticatedRequest } from '../types';

const router = Router();

// Menu item schema
const menuItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  category: z.enum(['pizza', 'sides', 'drinks', 'desserts']),
  sizes: z.record(z.string(), z.number()).optional(), // Record<string, number> for size:price mapping
  price: z.number().min(0).optional(),
  available: z.boolean().optional(),
  imageUrl: z.string().url().optional(),
});

// Opening hours schema
const openingHoursSchema = z.record(
  z.string(), // day of week
  z.object({
    open: z.string(), // time like "09:00"
    close: z.string(), // time like "22:00"
    closed: z.boolean().optional(),
  })
).optional();

// Discount schema
const discountSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, 'Discount name is required'),
  description: z.string().min(1, 'Discount description is required'),
  enabled: z.boolean().default(true),
  type: z.enum(['percentage', 'fixed_amount', 'buy_x_get_y']),
  value: z.number().min(0, 'Discount value must be positive'),
  conditions: z.object({
    orderType: z.enum(['delivery', 'collection']).optional(),
    minSubtotal: z.number().min(0).optional(),
    daysOfWeek: z.array(z.number().min(0).max(6)).optional(), // 0=Sunday to 6=Saturday
    category: z.enum(['pizza', 'sides', 'drinks', 'desserts']).optional(),
    itemNameContains: z.string().optional(),
  }).optional(),
  buyXGetY: z.object({
    buyQuantity: z.number().min(1),
    getQuantity: z.number().min(1),
    itemNameContains: z.string().optional(),
  }).optional(),
});

const createShopSchema = z.object({
  name: z.string().min(1, 'Shop name is required'),
  phone: z.string().regex(/^\+44\d{10}$|^\+998\d{9}$/, 'Phone must be UK (+44) or Uzbek (+998) format'),
  email: z.string().email('Invalid email address'),
  ownerMobile: z.string().regex(/^\+44\d{10}$|^\+998\d{9}$/, 'Owner mobile must be UK (+44) or Uzbek (+998) format'),
  menu: z.array(menuItemSchema).optional(),
  deliveryAreas: z.array(z.string()).optional(),
  discounts: z.array(discountSchema).optional(),
  settings: z
    .object({
      minimumDeliveryOrder: z.number().min(0, 'Minimum order must be positive').optional(),
      deliveryFee: z.number().min(0, 'Delivery fee must be positive').optional(),
      estimatedDeliveryTime: z.number().min(1, 'Delivery time must be at least 1 minute').optional(),
      estimatedCollectionTime: z.number().min(1, 'Collection time must be at least 1 minute').optional(),
      language: z.enum(['en', 'uz'], { errorMap: () => ({ message: 'Language must be either "en" (English) or "uz" (Uzbek)' }) }).optional(),
    })
    .optional(),
});

const updateShopSchema = z.object({
  name: z.string().min(1, 'Shop name is required').optional(),
  phone: z.string().regex(/^\+44\d{10}$|^\+998\d{9}$/, 'Phone must be UK (+44) or Uzbek (+998) format').optional(),
  email: z.string().email('Invalid email address').optional(),
  ownerMobile: z.string().regex(/^\+44\d{10}$|^\+998\d{9}$/, 'Owner mobile must be UK (+44) or Uzbek (+998) format').optional(),
  menu: z.array(menuItemSchema).optional(),
  deliveryAreas: z.array(z.string()).optional(),
  discounts: z.array(discountSchema).optional(),
  openingHours: openingHoursSchema,
  printerConfig: z
    .object({
      type: z.enum(['network', 'usb']),
      host: z.string().optional(),
      port: z.number().optional(),
      devicePath: z.string().optional(),
    })
    .optional(),
  posWebhook: z.string().url('Invalid webhook URL').optional(),
  settings: z
    .object({
      minimumDeliveryOrder: z.number().min(0, 'Minimum order must be positive').optional(),
      deliveryFee: z.number().min(0, 'Delivery fee must be positive').optional(),
      estimatedDeliveryTime: z.number().min(1, 'Delivery time must be at least 1 minute').optional(),
      estimatedCollectionTime: z.number().min(1, 'Collection time must be at least 1 minute').optional(),
      acceptingOrders: z.boolean().optional(),
      language: z.enum(['en', 'uz'], { errorMap: () => ({ message: 'Language must be either "en" (English) or "uz" (Uzbek)' }) }).optional(),
    })
    .optional(),
});

// POST /api/shops - Create new shop
router.post('/', validateRequest(createShopSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const shopData = req.body;

    // Check if phone already exists
    const existingShop = await Shop.findOne({ phone: shopData.phone });
    if (existingShop) {
      res.status(400).json({
        success: false,
        message: 'Shop with this phone number already exists',
      });
      return;
    }

    // Generate API key
    const apiKey = crypto.randomBytes(32).toString('hex');

    const shop = new Shop({
      ...shopData,
      apiKey,
    });

    await shop.save();

    logger.info('Shop created', { shopId: shop._id, name: shop.name });

    res.status(201).json({
      success: true,
      shop: {
        id: shop._id,
        name: shop.name,
        phone: shop.phone,
        apiKey: shop.apiKey,
      },
    });
  } catch (error) {
    logger.error('Shop creation error', { error });
    res.status(500).json({
      success: false,
      message: 'Failed to create shop',
    });
  }
});

// GET /api/shops/:id - Get shop by ID
router.get('/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    // Shop owners can only view their own shop
    if (!req.isSuperAdmin && req.shop?._id?.toString() !== req.params.id) {
      res.status(403).json({
        success: false,
        message: 'Forbidden: You can only view your own shop',
      });
      return;
    }

    const shop = await Shop.findById(req.params.id);

    if (!shop) {
      res.status(404).json({
        success: false,
        message: 'Shop not found',
      });
      return;
    }

    res.json({
      success: true,
      shop,
    });
  } catch (error) {
    logger.error('Shop fetch error', { error, shopId: req.params.id });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch shop',
    });
  }
});

// GET /api/shops - List all shops
router.get('/', authMiddleware, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    let shops;

    // Super admin can see all shops with API keys
    if (req.isSuperAdmin) {
      shops = await Shop.find();
    } else if (req.shop) {
      // Regular shop owners only see their own shop
      shops = [req.shop];
    } else {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    res.json({
      success: true,
      count: shops.length,
      shops,
    });
  } catch (error) {
    logger.error('Shops list error', { error });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch shops',
    });
  }
});

// PATCH /api/shops/:id - Update shop
router.patch(
  '/:id',
  authMiddleware,
  validateRequest(updateShopSchema),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      // Shop owners can only update their own shop
      if (!req.isSuperAdmin && req.shop?._id?.toString() !== req.params.id) {
        res.status(403).json({
          success: false,
          message: 'Forbidden: You can only update your own shop',
        });
        return;
      }

      const updates = req.body;

      // Prevent updating protected fields
      delete updates.apiKey;
      delete updates._id;
      delete updates.createdAt;
      delete updates.updatedAt;

      // If phone or email is being updated, check for uniqueness
      if (updates.phone) {
        const existingShop = await Shop.findOne({
          phone: updates.phone,
          _id: { $ne: req.params.id },
        });
        if (existingShop) {
          res.status(400).json({
            success: false,
            message: 'Phone number already in use by another shop',
          });
          return;
        }
      }

      if (updates.email) {
        const existingShop = await Shop.findOne({
          email: updates.email,
          _id: { $ne: req.params.id },
        });
        if (existingShop) {
          res.status(400).json({
            success: false,
            message: 'Email already in use by another shop',
          });
          return;
        }
      }

      const shop = await Shop.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });

      if (!shop) {
        res.status(404).json({
          success: false,
          message: 'Shop not found',
        });
        return;
      }

      logger.info('Shop updated', { shopId: shop._id, isSuperAdmin: req.isSuperAdmin });

      res.json({
        success: true,
        shop,
      });
    } catch (error: any) {
      logger.error('Shop update error', { error, shopId: req.params.id });

      // Handle Mongoose validation errors
      if (error.name === 'ValidationError') {
        res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: Object.values(error.errors).map((e: any) => e.message),
        });
        return;
      }

      res.status(500).json({
        success: false,
        message: 'Failed to update shop',
      });
    }
  }
);

// DELETE /api/shops/:id - Delete shop
router.delete('/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    // Only super admins can delete shops
    if (!req.isSuperAdmin) {
      res.status(403).json({
        success: false,
        message: 'Forbidden: Only super admins can delete shops',
      });
      return;
    }

    const shop = await Shop.findByIdAndDelete(req.params.id);

    if (!shop) {
      res.status(404).json({
        success: false,
        message: 'Shop not found',
      });
      return;
    }

    logger.info('Shop deleted', { shopId: req.params.id, name: shop.name });

    res.json({
      success: true,
      message: 'Shop deleted',
    });
  } catch (error) {
    logger.error('Shop deletion error', { error, shopId: req.params.id });
    res.status(500).json({
      success: false,
      message: 'Failed to delete shop',
    });
  }
});

export default router;
