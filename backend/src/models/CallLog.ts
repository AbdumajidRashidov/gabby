import mongoose, { Document, Schema } from 'mongoose';

export interface ICallLog extends Document {
  callSid: string;
  shopId: mongoose.Types.ObjectId;
  customerPhone: string;
  duration?: number;
  status: string;
  orderId?: mongoose.Types.ObjectId;
  transcript?: string;
  createdAt: Date;
  updatedAt: Date;
}

const callLogSchema = new Schema<ICallLog>(
  {
    callSid: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
      index: true,
    },
    customerPhone: {
      type: String,
      required: true,
    },
    duration: {
      type: Number,
      min: 0,
    },
    status: {
      type: String,
      required: true,
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: 'Order',
    },
    transcript: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Additional composite index for common queries
callLogSchema.index({ shopId: 1, createdAt: -1 });

export default mongoose.model<ICallLog>('CallLog', callLogSchema);
