import mongoose from "mongoose";

const BatchSchema = new mongoose.Schema({
  batchId: { type: String, required: true },
  quantity: { type: Number, required: true },
  expiryDate: { type: Date }
});

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String, required: true },
  unitPrice: { type: Number, required: true },
  reorderLevel: { type: Number, required: true },
  returnQuantity: { type: Number, default: 0 },
  batches: [BatchSchema],
}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

productSchema.virtual('stock').get(function () {
  if (!this.batches || this.batches.length === 0) {
    return 0;
  }
  return this.batches.reduce((total, batch) => total + (batch.quantity || 0), 0);
});

const Product = mongoose.model("Product", productSchema);
export default Product;