import cron from "node-cron";
import Product from "../models/Product.js";
import Notification from "../models/Notification.js";
import Transaction from "../models/Transaction.js";
import Customer from "../models/Customer.js";


// Create or update notification 
async function upsertNotification({ uniqueKey, type, title, message, refType, refId, meta }) {
  return Notification.findOneAndUpdate(
    { uniqueKey },
    {
      type,
      title,
      message,
      refType,
      refId,
      meta,
      isRead: false,
      updatedAt: new Date()
    },
    { upsert: true, new: true }
  );
}

// Monitoring: Low stock, expiry, payment due
// Runs daily at 8:00 AM

export function startMonitorJobs() {
  cron.schedule("00 08 * * *", async () => {
    console.log(" Running daily monitoring job...");

    try {
      const today = new Date();
      const expireThreshold = new Date();
      expireThreshold.setDate(today.getDate() + 30);

      const dueThreshold = new Date();
      dueThreshold.setDate(today.getDate() + 7);

      // Low stock + Expiry check

      const products = await Product.find({});

      for (const p of products) {
        const totalQty = p.batches.reduce((sum, b) => sum + b.quantity, 0);

        // Low stock
        if (totalQty <= p.reorderLevel) {
          await upsertNotification({
            uniqueKey: `LOW_STOCK::${p._id}`,
            type: "LOW_STOCK",
            title: `Low stock: ${p.name}`,
            message: `${p.name} stock (${totalQty}) is below or equal to reorder level (${p.reorderLevel}).`,
            refType: "Product",
            refId: p._id,
            meta: { productId: p._id, totalQty, reorderLevel: p.reorderLevel }
          });
        }

        // Expiry (within 30 days)
        for (const b of p.batches) {
          if (!b.expiryDate) continue;

          const expiry = new Date(b.expiryDate);

          if (expiry >= today && expiry <= expireThreshold) {
            await upsertNotification({
              uniqueKey: `EXPIRY::${p._id}::${b.batchId}`,
              type: "EXPIRY",
              title: `Expiry Alert: ${p.name} (Batch ${b.batchId})`,
              message: `${b.quantity} units of ${p.name} (Batch ${b.batchId}) expire on ${expiry.toLocaleDateString()}.`,
              refType: "Product",
              refId: p._id,
              meta: { batchId: b.batchId, expiryDate: expiry, qty: b.quantity }
            });
          }
        }
      }

      // Payment due alerts (due within 7 days + unpaid/partial)

      const transactions = await Transaction.find({
        balanceAmount: { $gt: 0 },
        dueDate: { $exists: true }
      }).populate("customerId");

      for (const t of transactions) {
        const due = new Date(t.dueDate);

        // Only if due date is within next 7 days
        if (due <= dueThreshold) {
          await upsertNotification({
            uniqueKey: `PAYMENT_DUE::${t._id}`,
            type: "PAYMENT_DUE",
            title: `Upcoming Payment Due: ${t.customerId.name}`,
            message: `Transaction of LKR ${t.balanceAmount} is due on ${due.toLocaleDateString()} for customer ${t.customerId.name}.`,
            refType: "Transaction",
            refId: t._id,
            meta: {
              customerId: t.customerId._id,
              dueDate: due,
              balanceAmount: t.balanceAmount
            }
          });
        }
      }

      console.log(" Monitoring job completed.");

    } catch (error) {
      console.error(" Error in monitor job:", error);
    }
  });
}