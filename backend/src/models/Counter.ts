import mongoose, { Document, Schema } from 'mongoose';

/**
 * Counter model for atomic sequence generation
 * Used to prevent race conditions in auto-incrementing fields
 */
export interface ICounter extends Document {
  _id: string; // The name of the sequence (e.g., 'orderNumber')
  seq: number; // Current sequence value
}

const counterSchema = new Schema<ICounter>({
  _id: {
    type: String,
    required: true,
  },
  seq: {
    type: Number,
    default: 1000, // Starting order number
  },
});

/**
 * Get the next sequence number atomically
 * @param sequenceName - The name of the sequence
 * @returns The next sequence number
 */
export async function getNextSequence(sequenceName: string): Promise<number> {
  const counter = await Counter.findByIdAndUpdate(
    sequenceName,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return counter.seq;
}

const Counter = mongoose.model<ICounter>('Counter', counterSchema);

export default Counter;
