import mongoose, { Document, Schema } from 'mongoose';

export interface IShop extends Document {
  name: string;
  phone: string;
  email: string;
  ownerMobile: string;
  menu: any[];
  deliveryAreas: string[];
  openingHours: any;
  printerConfig?: {
    type: 'network' | 'usb';
    host?: string;
    port?: number;
    devicePath?: string;
  };
  posWebhook?: string;
  settings: {
    minimumDeliveryOrder: number;
    deliveryFee: number;
    estimatedDeliveryTime: number;
    estimatedCollectionTime: number;
    acceptingOrders: boolean;
  };
  apiKey: string;
  createdAt: Date;
  updatedAt: Date;
}

const shopSchema = new Schema<IShop>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      match: /^\+44\d{10}$/,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    ownerMobile: {
      type: String,
      required: true,
      match: /^\+44\d{10}$/,
    },
    menu: {
      type: [Object],
      default: [],
    },
    deliveryAreas: {
      type: [String],
      default: [],
    },
    openingHours: {
      type: Schema.Types.Mixed,
      default: {},
    },
    printerConfig: {
      type: {
        type: String,
        enum: ['network', 'usb'],
      },
      host: String,
      port: Number,
      devicePath: String,
    },
    posWebhook: {
      type: String,
      trim: true,
    },
    settings: {
      minimumDeliveryOrder: {
        type: Number,
        default: 10.0,
      },
      deliveryFee: {
        type: Number,
        default: 2.5,
      },
      estimatedDeliveryTime: {
        type: Number,
        default: 45,
      },
      estimatedCollectionTime: {
        type: Number,
        default: 20,
      },
      acceptingOrders: {
        type: Boolean,
        default: true,
      },
    },
    apiKey: {
      type: String,
      required: true,
      unique: true,
    },
  },
  {
    timestamps: true,
  }
);

// Note: phone and apiKey indexes are already created via unique: true in schema

export default mongoose.model<IShop>('Shop', shopSchema);
