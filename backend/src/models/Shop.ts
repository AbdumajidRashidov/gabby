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

export interface IDiscount {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  type: 'percentage' | 'fixed_amount' | 'buy_x_get_y';
  value: number; // For percentage (0-100) or fixed amount
  conditions?: {
    orderType?: 'delivery' | 'collection'; // Apply only to specific order type
    minSubtotal?: number; // Minimum order subtotal required
    daysOfWeek?: number[]; // 0=Sunday, 1=Monday, etc.
    category?: 'pizza' | 'sides' | 'drinks' | 'desserts'; // Apply to specific category
    itemNameContains?: string; // Apply to items containing this text
  };
  buyXGetY?: {
    buyQuantity: number;
    getQuantity: number;
    itemNameContains?: string; // e.g., "pizza" for 2-for-1 pizzas
  };
}

export interface IShop extends Document {
  name: string;
  phone: string;
  email: string;
  ownerMobile: string;
  menu: IMenuItem[];
  deliveryAreas: string[];
  openingHours: IOpeningHours;
  discounts: IDiscount[]; // Configurable discounts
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
    language?: 'en' | 'uz';  // Voice agent language: en (English) or uz (Uzbek)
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
      validate: {
        validator: function(v: string) {
          // UK phone: +44XXXXXXXXXX or Uzbek phone: +998XXXXXXXXX
          return /^\+44\d{10}$/.test(v) || /^\+998\d{9}$/.test(v);
        },
        message: (props: any) => `${props.value} is not a valid UK (+44) or Uzbek (+998) phone number!`
      }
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
      validate: {
        validator: function(v: string) {
          // UK phone: +44XXXXXXXXXX or Uzbek phone: +998XXXXXXXXX
          return /^\+44\d{10}$/.test(v) || /^\+998\d{9}$/.test(v);
        },
        message: (props: any) => `${props.value} is not a valid UK (+44) or Uzbek (+998) phone number!`
      }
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
    discounts: {
      type: [
        {
          id: { type: String, required: true },
          name: { type: String, required: true },
          description: { type: String, required: true },
          enabled: { type: Boolean, default: true },
          type: {
            type: String,
            enum: ['percentage', 'fixed_amount', 'buy_x_get_y'],
            required: true,
          },
          value: { type: Number, required: true },
          conditions: {
            orderType: {
              type: String,
              enum: ['delivery', 'collection'],
            },
            minSubtotal: Number,
            daysOfWeek: [Number],
            category: {
              type: String,
              enum: ['pizza', 'sides', 'drinks', 'desserts'],
            },
            itemNameContains: String,
          },
          buyXGetY: {
            buyQuantity: Number,
            getQuantity: Number,
            itemNameContains: String,
          },
        },
      ],
      default: [],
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
      language: {
        type: String,
        enum: ['en', 'uz'],
        default: 'en',  // Default to English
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
