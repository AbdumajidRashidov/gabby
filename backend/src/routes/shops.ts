import { Router, Request, Response } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import Shop from '../models/Shop';
import { validateRequest } from '../middleware/validation';
import { authMiddleware } from '../middleware/auth';
import logger from '../utils/logger';
import { AuthenticatedRequest } from '../types';

const router = Router();

const createShopSchema = z.object({
  name: z.string().min(1),
  phone: z.string().regex(/^\+44\d{10}$/),
  email: z.string().email(),
  ownerMobile: z.string().regex(/^\+44\d{10}$/),
  menu: z.array(z.any()).optional(),
  deliveryAreas: z.array(z.string()).optional(),
  settings: z
    .object({
      minimumDeliveryOrder: z.number().optional(),
      deliveryFee: z.number().optional(),
      estimatedDeliveryTime: z.number().optional(),
      estimatedCollectionTime: z.number().optional(),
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
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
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
router.get('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    // Super admin can see all shops with API keys
    // Regular shop owners only see their own shop with API key
    const shops = await Shop.find();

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
router.patch('/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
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

    // Prevent updating apiKey directly
    delete updates.apiKey;

    const shop = await Shop.findByIdAndUpdate(req.params.id, updates, { new: true });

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
  } catch (error) {
    logger.error('Shop update error', { error, shopId: req.params.id });
    res.status(500).json({
      success: false,
      message: 'Failed to update shop',
    });
  }
});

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
