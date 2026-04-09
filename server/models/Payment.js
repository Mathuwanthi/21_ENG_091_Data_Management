import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema({
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
    deletedCustomerName: { type: String }, 
    date: { type: Date, required: true },
    amount: { type: Number, required: true },
    mode: { type: String, enum: ["cash", "card"], required: true }
}, { timestamps: true });

const Payment = mongoose.model("Payment", paymentSchema);
export default Payment;