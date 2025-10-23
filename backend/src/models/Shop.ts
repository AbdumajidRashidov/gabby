import mongoose, { Document, Schema } from 'mongoose';

export interface IMenuItem {
  id: string;
  name: string;
  description?: string;
  category: 'pizza' | 'sides' | 'drinks' | 'desserts';
  sizes?: Record<string, number>;
  price?: number;
  available: boolean;
  imageUrl?: string;
}

export interface IDayHours {
  open: string;
  close: string;
  closed: boolean;
}

export interface IOpeningHours {
  monday?: IDayHours;
  tuesday?: IDayHours;
  wednesday?: IDayHours;
  thursday?: IDayHours;
  friday?: IDayHours;
  saturday?: IDayHours;
  sunday?: IDayHours;
  [key: string]: IDayHours | undefined;
}

export interface IShop extends Document {
  name: string;
  phone: string;
  email: string;
  ownerMobile: string;
  menu: IMenuItem[];
  deliveryAreas: string[];
  openingHours: IOpeningHours;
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
      type: [
        {
          id: { type: String, required: true },
          name: { type: String, required: true },
          description: String,
          category: {
            type: String,
            enum: ['pizza', 'sides', 'drinks', 'desserts'],
            required: true,
          },
          sizes: Schema.Types.Mixed, // Record<string, number>
          price: Number,
          available: { type: Boolean, default: true },
          imageUrl: String,
        },
      ],
      default: [],
    },
    deliveryAreas: {
      type: [String],
      default: [],
    },
    openingHours: {
      type: Schema.Types.Mixed, // Complex nested structure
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
