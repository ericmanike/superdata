import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IOrder extends Document {
    user?: mongoose.Types.ObjectId; // Optional — guests have no user ID
    transaction_id: string;
    bundleName: string;
    network: string;
    price: number;
    phoneNumber: string;

    status: 'pending' | 'delivered' | 'failed' | 'reversed' | 'processing';
    transactionId?: string; // External or generated ID
    fullName?: string;
    ghanaCard?: string;
    location?: string;
    createdAt: Date;
    updatedAt: Date;
}
const OrderSchema = new Schema<IOrder>(
    {
        user: { type: Schema.Types.ObjectId, ref: 'User', required: false },
        transaction_id: { type: String, required: true, unique: true },
        bundleName: { type: String, required: true },
        network: { type: String, required: true },
        price: { type: Number, required: true },
        phoneNumber: { type: String, required: true },
        status: {
            type: String,
            enum: ['pending', 'delivered', 'failed', 'reversed', 'processing'],
            default: 'processing'
        },
        transactionId: { type: String },
        fullName: { type: String },
        ghanaCard: { type: String },
        location: { type: String },
    },
    { timestamps: true }
);

const Order: Model<IOrder> = mongoose.models.Order || mongoose.model<IOrder>('Order', OrderSchema);

export default Order;
