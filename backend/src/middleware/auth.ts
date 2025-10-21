import { Response, NextFunction } from 'express';
import Shop from '../models/Shop';
import { AuthenticatedRequest } from '../types';
import logger from '../utils/logger';

export async function authMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Missing or invalid authorization header',
      });
      return;
    }

    const apiKey = authHeader.substring(7);

    // Check if it's super admin
    const superAdminKey = process.env.SUPER_ADMIN_API_KEY || 'SUPER_ADMIN_SECRET_KEY_2024';
    if (apiKey === superAdminKey) {
      req.isSuperAdmin = true;
      req.shop = null; // Super admin doesn't belong to a specific shop
      logger.info('Super admin authenticated');
      next();
      return;
    }

    // Check if it's a shop API key
    const shop = await Shop.findOne({ apiKey });

    if (!shop) {
      logger.warn('Invalid API key attempted', { apiKey: apiKey.substring(0, 8) });
      res.status(401).json({
        success: false,
        message: 'Invalid API key',
      });
      return;
    }

    req.shop = shop;
    req.isSuperAdmin = false;
    next();
  } catch (error) {
    logger.error('Auth middleware error', { error });
    res.status(500).json({
      success: false,
      message: 'Authentication error',
    });
  }
}
