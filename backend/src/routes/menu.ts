import { Router, Request, Response } from 'express';
import Shop from '../models/Shop';
import { authMiddleware } from '../middleware/auth';
import logger from '../utils/logger';

const router = Router();

// GET /api/menu/:shopId - Get shop menu
router.get('/:shopId', async (req: Request, res: Response): Promise<void> => {
  try {
    const shop = await Shop.findById(req.params.shopId);

    if (!shop) {
      res.status(404).json({
        success: false,
        message: 'Shop not found',
      });
      return;
    }

    res.json({
      success: true,
      menu: shop.menu,
    });
  } catch (error) {
    logger.error('Menu fetch error', { error, shopId: req.params.shopId });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch menu',
    });
  }
});

// PUT /api/menu/:shopId - Update shop menu
router.put('/:shopId', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { menu } = req.body;

    const shop = await Shop.findByIdAndUpdate(req.params.shopId, { menu }, { new: true });

    if (!shop) {
      res.status(404).json({
        success: false,
        message: 'Shop not found',
      });
      return;
    }

    logger.info('Menu updated', { shopId: shop._id });

    res.json({
      success: true,
      menu: shop.menu,
    });
  } catch (error) {
    logger.error('Menu update error', { error, shopId: req.params.shopId });
    res.status(500).json({
      success: false,
      message: 'Failed to update menu',
    });
  }
});

export default router;
