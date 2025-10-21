import { Router, Request, Response } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import Shop from '../models/Shop';
import { validatePostcodeFormat, normalizePostcode, getPostcodePrefix } from '../services/postcode';
import { validateRequest } from '../middleware/validation';
import logger from '../utils/logger';

const router = Router();

const validatePostcodeSchema = z.object({
  postcode: z.string().min(5).max(10),
  shopId: z.string(),
});

router.post(
  '/validate',
  validateRequest(validatePostcodeSchema),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { postcode, shopId } = req.body;

      // Validate format
      if (!validatePostcodeFormat(postcode)) {
        res.status(200).json({
          valid: false,
          postcode,
          message: "Sorry, that doesn't look like a valid UK postcode. Could you check and try again?",
        });
        return;
      }

      // Normalize postcode
      const normalized = normalizePostcode(postcode);

      // Validate shopId is a valid MongoDB ObjectId
      if (!mongoose.Types.ObjectId.isValid(shopId)) {
        logger.error('Invalid shopId format', { shopId });
        res.status(400).json({
          success: false,
          message: 'Invalid shop ID format',
        });
        return;
      }

      // Fetch shop
      const shop = await Shop.findById(shopId);
      if (!shop) {
        res.status(404).json({
          success: false,
          message: 'Shop not found',
        });
        return;
      }

      // Extract postcode prefix
      const prefix = getPostcodePrefix(normalized);

      // Check if in delivery areas
      const isInDeliveryArea = shop.deliveryAreas.some((area) => prefix.startsWith(area.toUpperCase()));

      if (isInDeliveryArea) {
        logger.info('Postcode validated', { postcode: normalized, shopId, valid: true });
        res.json({
          valid: true,
          postcode: normalized,
          deliveryFee: shop.settings.deliveryFee,
          message: `Yes, we deliver to ${normalized}! Delivery fee is £${shop.settings.deliveryFee.toFixed(2)}.`,
        });
      } else {
        logger.info('Postcode not in delivery area', { postcode: normalized, shopId, valid: false });
        res.json({
          valid: false,
          postcode: normalized,
          message: `Sorry, we don't deliver to ${normalized}. Would you like to collect your order instead?`,
        });
      }
    } catch (error) {
      logger.error('Postcode validation error', { error });
      res.status(500).json({
        success: false,
        message: 'Error validating postcode',
      });
    }
  }
);

export default router;
