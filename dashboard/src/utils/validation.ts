import { z } from 'zod';

/**
 * Validation schema for creating a new shop
 */
export const createShopSchema = z.object({
  name: z.string().min(1, 'Shop name is required'),
  phone: z
    .string()
    .regex(/^\+44\d{10}$/, 'Phone must be in format +44xxxxxxxxxx (e.g., +441234567890)'),
  email: z.string().email('Invalid email address'),
  ownerMobile: z
    .string()
    .regex(/^\+44\d{10}$/, 'Owner mobile must be in format +44xxxxxxxxxx (e.g., +441234567890)'),
  deliveryAreas: z.string().optional(),
  minimumDeliveryOrder: z
    .string()
    .refine((val) => !isNaN(Number(val)) && Number(val) >= 0, {
      message: 'Minimum order must be a positive number',
    }),
  deliveryFee: z
    .string()
    .refine((val) => !isNaN(Number(val)) && Number(val) >= 0, {
      message: 'Delivery fee must be a positive number',
    }),
  estimatedDeliveryTime: z
    .string()
    .refine((val) => !isNaN(Number(val)) && Number(val) >= 1, {
      message: 'Delivery time must be at least 1 minute',
    }),
  estimatedCollectionTime: z
    .string()
    .refine((val) => !isNaN(Number(val)) && Number(val) >= 1, {
      message: 'Collection time must be at least 1 minute',
    }),
});

export type CreateShopFormData = z.infer<typeof createShopSchema>;

/**
 * Validation schema for updating a shop
 */
export const updateShopSchema = z.object({
  name: z.string().min(1, 'Shop name is required').optional(),
  phone: z
    .string()
    .regex(/^\+44\d{10}$/, 'Phone must be in format +44xxxxxxxxxx')
    .optional(),
  email: z.string().email('Invalid email address').optional(),
  ownerMobile: z
    .string()
    .regex(/^\+44\d{10}$/, 'Owner mobile must be in format +44xxxxxxxxxx')
    .optional(),
  deliveryAreas: z.array(z.string()).optional(),
  settings: z
    .object({
      minimumDeliveryOrder: z.number().min(0, 'Minimum order must be positive').optional(),
      deliveryFee: z.number().min(0, 'Delivery fee must be positive').optional(),
      estimatedDeliveryTime: z.number().min(1, 'Delivery time must be at least 1 minute').optional(),
      estimatedCollectionTime: z.number().min(1, 'Collection time must be at least 1 minute').optional(),
      acceptingOrders: z.boolean().optional(),
    })
    .optional(),
});

export type UpdateShopFormData = z.infer<typeof updateShopSchema>;

/**
 * Helper to format validation errors for display
 */
export function formatValidationErrors(errors: z.ZodError): Record<string, string> {
  const formatted: Record<string, string> = {};
  errors.errors.forEach((error) => {
    const path = error.path.join('.');
    formatted[path] = error.message;
  });
  return formatted;
}

/**
 * Helper to validate form data and return errors
 */
export function validateForm<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: Record<string, string> } {
  const result = schema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data };
  }

  return {
    success: false,
    errors: formatValidationErrors(result.error),
  };
}
