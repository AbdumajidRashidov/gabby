import mongoose, { Document, Schema } from 'mongoose';
import { getNextSequence } from './Counter';

export interface IOrder extends Document {
  orderNumber: number;
  shopId: mongoose.Types.ObjectId;
  customerName: string;
  customerPhone: string;
  orderType: 'delivery' | 'collection';
  items: Array<{
    menuItemId?: string;
    name: string;
    size?: string;
    quantity: number;
    price: number;
    specialInstructions?: string;
  }>;
  total: number;
  subtotal?: number;
  discount?: number;
  discountApplied?: string;
  deliveryFee?: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'out_for_delivery' | 'delivered' | 'cancelled';
  specialInstructions?: string;
  address?: {
    line1?: string;
    line2?: string;
    city?: string;
    postcode?: string;
  };
  estimatedTime?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: {
      type: Number,
      unique: true,
    },
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
      index: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    customerPhone: {
      type: String,
      required: true,
      validate: {
        validator: function(v: string) {
          // UK format: 07123456789 or 01234567890 (10-11 digits starting with 0)
          // International UK: +447123456789 (13 digits)
          // Uzbek: +998901234567 (12 digits starting with +998)
          return /^0[1-9]\d{8,9}$/.test(v) || /^\+44[1-9]\d{9,10}$/.test(v) || /^\+998[0-9]{9}$/.test(v);
        },
        message: (props: any) => `${props.value} is not a valid UK or Uzbek phone number!`
      }
    },
    orderType: {
      type: String,
      enum: ['delivery', 'collection'],
      required: true,
    },
    items: [
      {
        menuItemId: String,
        name: {
          type: String,
          required: true,
        },
        size: String,
        quantity: {
          type: Number,
          required: true,
          min: 1,
        },
        price: {
          type: Number,
          required: true,
          min: 0,
        },
        specialInstructions: String,
      },
    ],
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    subtotal: {
      type: Number,
      min: 0,
    },
    discount: {
      type: Number,
      min: 0,
      default: 0,
    },
    discountApplied: {
      type: String,
    },
    deliveryFee: {
      type: Number,
      min: 0,
      default: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled'],
      default: 'pending',
    },
    specialInstructions: {
      type: String,
      trim: true,
    },
    address: {
      line1: String,
      line2: String,
      city: String,
      postcode: String,
    },
    estimatedTime: Date,
  },
  {
    timestamps: true,
  }
);

// Auto-increment orderNumber using atomic counter
// This prevents race conditions when multiple orders are created simultaneously
orderSchema.pre('save', async function (next) {
  if (!this.orderNumber) {
    this.orderNumber = await getNextSequence('orderNumber');
  }
  next();
});

// Indexes for query optimization
// 1. Compound index for shop orders sorted by date (most common query)
orderSchema.index({ shopId: 1, createdAt: -1 });

// 2. Compound index for filtering by shop and status
orderSchema.index({ shopId: 1, status: 1, createdAt: -1 });

// 3. Single field index for status filtering across all shops
orderSchema.index({ status: 1 });

// 4. Text index for search functionality
orderSchema.index({
  customerName: 'text',
  customerPhone: 'text',
});

// 5. Index for order number lookups (already unique, but explicit for clarity)
// Note: orderNumber already has unique: true which creates an index

export default mongoose.model<IOrder>('Order', orderSchema);
