import mongoose, { Schema, Document, Model } from "mongoose";

export interface IAfaOrder extends Document {
  user?: mongoose.Types.ObjectId;
  transaction_id: string;
  fullName: string;
  phoneNumber: string;
  ghanaCard: string;
  location: string;
  network: string;
  bundleName: string;
  price: number;
  status: "pending" | "processing" | "delivered" | "completed" | "failed" | "refunded";
  providerResponse?: any;
  createdAt: Date;
  updatedAt: Date;
}

const AfaOrderSchema = new Schema<IAfaOrder>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: false },
    transaction_id: { type: String, required: true, unique: true },
    fullName: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    ghanaCard: { type: String, required: true },
    location: { type: String, required: true },
    network: { type: String, default: "MTN" },
    bundleName: { type: String, default: "AFA Registration Package" },
    price: { type: Number, required: true },
    status: {
      type: String,
      enum: ["pending", "processing", "delivered", "completed", "failed", "refunded"],
      default: "pending",
    },
    providerResponse: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

const AfaOrder: Model<IAfaOrder> =
  mongoose.models.AfaOrder || mongoose.model<IAfaOrder>("AfaOrder", AfaOrderSchema);

export default AfaOrder;
