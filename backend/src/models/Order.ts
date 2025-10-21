import mongoose, { Document, Schema } from 'mongoose';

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
      match: /^0[127]\d{8,9}$/,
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

// Auto-increment orderNumber
orderSchema.pre('save', async function (next) {
  if (!this.orderNumber) {
    const lastOrder = await mongoose.model('Order').findOne({}, {}, { sort: { orderNumber: -1 } });
    this.orderNumber = lastOrder ? lastOrder.orderNumber + 1 : 1000;
  }
  next();
});

// Additional composite index for common queries
orderSchema.index({ shopId: 1, createdAt: -1 });
orderSchema.index({ status: 1 });

export default mongoose.model<IOrder>('Order', orderSchema);
