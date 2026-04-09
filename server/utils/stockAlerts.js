import Notification from "../models/Notification.js";

export const checkLowStockAndNotify = async (product) => {
  const totalQty = product.batches.reduce((sum, b) => sum + (b.quantity || 0), 0);

  if (totalQty <= product.reorderLevel) {
    await Notification.findOneAndUpdate(
      { uniqueKey: `LOW_STOCK::${product._id}` },
      {
        $setOnInsert: {
          type: "LOW_STOCK",
          title: `Low stock alert for ${product.name}`,
          message: `${product.name} stock is low. Current: ${totalQty}, Reorder Level: ${product.reorderLevel}.`,
          refType: "Product",
          refId: product._id,
          meta: { totalQty, reorderLevel: product.reorderLevel },
          uniqueKey: `LOW_STOCK::${product._id}`,
        }
      },
      { upsert: true, new: true }
    );
  } else {
    await Notification.findOneAndDelete({ uniqueKey: `LOW_STOCK::${product._id}` });
  }
};