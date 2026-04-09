import mongoose from "mongoose";

const returnItemSchema = new mongoose.Schema({
    productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
    },
    quantity: {
        type: Number,
        required: true,
        min: 1,
    },
    reason: {
        type: String,
        required: true,
    },
    condition: {
        type: String,
        enum: ["Resellable", "Damaged"],
        required: true,
    },
});

const returnSchema = new mongoose.Schema(
    {
        transactionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Transaction",
            required: true,
        },
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Customer",
            required: true,
        },
        date: {
            type: Date,
            default: Date.now,
        },
        items: [returnItemSchema],
        totalRefundAmount: {
            type: Number,
            required: true,
            default: 0,
        },
    },
    { timestamps: true }
);

export default mongoose.model("Return", returnSchema);
