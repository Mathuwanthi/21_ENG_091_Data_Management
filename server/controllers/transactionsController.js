import Customer from "../models/Customer.js";
import Transaction from "../models/Transaction.js";
import Product from "../models/Product.js";
import mongoose from "mongoose";
import { checkLowStockAndNotify } from "../utils/stockAlerts.js";

export const createTransaction = async (req, res) => {
  try {
    const { customerId, items, dueDate, status, amountPaid } = req.body;

    const totalAmount = items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0
    );

    let balanceAmount =
      status === "Paid"
        ? 0
        : status === "Partial"
          ? totalAmount - amountPaid
          : totalAmount;

    const newTransaction = new Transaction({
      customerId,
      items,
      totalAmount,
      amountPaid:
        status === "Paid"
          ? totalAmount
          : status === "Partial"
            ? amountPaid
            : 0,
      balanceAmount,
      dueDate,
      status,
    });

    const saved = await newTransaction.save();

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) continue;

      let qtyToDeduct = item.quantity;

      product.batches.sort((a, b) => {
        if (!a.expiryDate) return 1;
        if (!b.expiryDate) return -1;
        return new Date(a.expiryDate) - new Date(b.expiryDate);
      });

      for (let batch of product.batches) {
        if (qtyToDeduct <= 0) break;

        const available = batch.quantity;

        if (available <= qtyToDeduct) {
          qtyToDeduct -= available;
          batch.quantity = 0;
        } else {
          batch.quantity -= qtyToDeduct;
          qtyToDeduct = 0;
        }
      }

      product.batches = product.batches.filter((b) => b.quantity > 0);

      await product.save();

      // Low stock check
      await checkLowStockAndNotify(product);
    }

    const customer = await Customer.findById(customerId);
    if (customer) {
      if (status === "Partial" || status === "Unpaid") {
        customer.totalDue += balanceAmount;
      }
      await customer.save();
    }

    res.status(201).json({ success: true, transaction: saved });

  } catch (error) {
    res.status(500).json({
      message: "Failed to create transaction",
      error: error.message,
    });
  }
};

export const getAllTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find()
      .populate("customerId", "name")
      .populate("items.productId", "name");

    const transformed = transactions.map((t) => ({
      _id: t._id,
      customerName: t.customerId?.name || "Unknown",
      customerId: t.customerId,
      date: t.date,
      dueDate: t.dueDate,
      totalAmount: t.totalAmount,
      amountPaid: t.amountPaid,
      balanceAmount: t.balanceAmount,
      status: t.status,
      items: t.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
    }));


    res.status(200).json({ success: true, transactions: transformed });
  } catch (error) {
    res.status(500).json({ message: "Error fetching transactions", error: error.message });
  }
};


export const getTransactionById = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate("customerId", "name")
      .populate("items.productId", "name");
    if (!transaction) return res.status(404).json({ message: "Transaction not found" });
    res.status(200).json(transaction);
  } catch (error) {
    res.status(500).json({ message: "Error fetching transaction", error: error.message });
  }
};

export const updateTransaction = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { customerId, items, dueDate, status, amountPaid } = req.body;

    if (status === "Partial" && amountPaid == null)
      return res.status(400).json({ message: "amountPaid is required for partial payments" });

    const transaction = await Transaction.findById(req.params.id).session(session);
    if (!transaction) {
      await session.abortTransaction();
      return res.status(404).json({ message: "Transaction not found" });
    }

    // Store old balance amount to calculate difference
    const oldBalanceAmount = transaction.balanceAmount;
    const oldCustomerId = transaction.customerId;

    // Restore previous stock 
    for (const oldItem of transaction.items) {
      const product = await Product.findById(oldItem.productId).session(session);
      if (!product) continue;

      // Add entire quantity back into a new batch
      product.batches.push({
        batchId: `RESTORE_${Date.now()}`,
        quantity: oldItem.quantity,
        expiryDate: null,
      });

      await product.save({ session });
      await checkLowStockAndNotify(product);
    }

    // Calculate new totals
    const totalAmount = items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0
    );

    const balanceAmount =
      status === "Paid"
        ? 0
        : status === "Partial"
          ? totalAmount - amountPaid
          : totalAmount;

    // Update transaction fields
    transaction.customerId = customerId;
    transaction.items = items;
    transaction.totalAmount = totalAmount;
    transaction.amountPaid =
      status === "Paid"
        ? totalAmount
        : status === "Partial"
          ? amountPaid
          : 0;
    transaction.balanceAmount = balanceAmount;
    transaction.dueDate = dueDate;
    transaction.status = status;

    const updated = await transaction.save({ session });

    // Deduct stock again 
    for (const item of items) {
      const product = await Product.findById(item.productId).session(session);
      if (!product) continue;

      let qtyToDeduct = item.quantity;

      product.batches.sort((a, b) => {
        if (!a.expiryDate) return 1;
        if (!b.expiryDate) return -1;
        return new Date(a.expiryDate) - new Date(b.expiryDate);
      });

      for (let batch of product.batches) {
        if (qtyToDeduct <= 0) break;

        const available = batch.quantity;

        if (available <= qtyToDeduct) {
          qtyToDeduct -= available;
          batch.quantity = 0;
        } else {
          batch.quantity -= qtyToDeduct;
          qtyToDeduct = 0;
        }
      }

      product.batches = product.batches.filter((b) => b.quantity > 0);

      await product.save({ session });

      // Low stock check
      await checkLowStockAndNotify(product);
    }

    // Update customer balance
    const balanceDifference = balanceAmount - oldBalanceAmount;

    // If customer changed, update both old and new customer
    if (oldCustomerId.toString() !== customerId.toString()) {
      await Customer.findByIdAndUpdate(
        oldCustomerId,
        { $inc: { totalDue: -oldBalanceAmount } },
        { session }
      );

      // Add new balance to new customer
      await Customer.findByIdAndUpdate(
        customerId,
        { $inc: { totalDue: balanceAmount } },
        { session }
      );
    } else {
      await Customer.findByIdAndUpdate(
        customerId,
        { $inc: { totalDue: balanceDifference } },
        { session }
      );
    }

    await session.commitTransaction();
    res.status(200).json({
      success: true,
      transaction: updated,
      message: "Transaction updated and customer balance adjusted"
    });

  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({
      success: false,
      message: "Error updating transaction",
      error: error.message
    });
  } finally {
    session.endSession();
  }
};


export const deleteTransaction = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Find the transaction first
    const transaction = await Transaction.findById(req.params.id).session(session);
    if (!transaction) {
      await session.abortTransaction();
      return res.status(404).json({ message: "Transaction not found" });
    }

    // Reverse the customer's totalDue 
    await Customer.findByIdAndUpdate(
      transaction.customerId,
      { $inc: { totalDue: -transaction.balanceAmount } },
      { session }
    );

    // Delete the transaction
    await Transaction.findByIdAndDelete(req.params.id).session(session);

    await session.commitTransaction();
    res.status(200).json({
      success: true,
      message: "Transaction deleted successfully and customer balance updated"
    });
  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({
      success: false,
      message: "Error deleting transaction",
      error: error.message
    });
  } finally {
    session.endSession();
  }
};

// Get all transactions for a specific customer
export const getTransactionsByCustomer = async (req, res) => {
  try {
    const { customerId } = req.params;

    const transactions = await Transaction.find({ customerId })
      .sort({ date: -1 });

    res.json({ success: true, transactions });
  } catch (err) {
    console.error("Error fetching customer transactions:", err);
    res.status(500).json({ success: false, error: "Server error" });
  }
};