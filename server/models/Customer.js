import mongoose from "mongoose";

const customerSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  address: { type: String, required: true },
  joined: { type: Date, required: true },
  totalDue: { type: Number, default: 0 }
});

export default mongoose.model("Customer", customerSchema);