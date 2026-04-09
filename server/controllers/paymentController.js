import Payment from "../models/Payment.js";
import Customer from "../models/Customer.js";
import Transaction from "../models/Transaction.js";
import mongoose from "mongoose";

// Create payment
export const createPayment = async (req, res) => {
  try {
    const { customer, amount, date, mode } = req.body;

    if (!customer || !amount || !mode) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    let paymentAmount = Number(amount);

    // Fetch customer
    const customerData = await Customer.findById(customer);
    if (!customerData)
      return res.status(404).json({ error: "Customer not found" });

    // Get all unpaid or partial transactions
    let transactions = await Transaction.find({
      customerId: customer,
      balanceAmount: { $gt: 0 },
    }).sort({ dueDate: 1 }); // FIFO by earliest due

    // Apply payment 
    for (let txn of transactions) {
      if (paymentAmount <= 0) break;

      const deduct = Math.min(paymentAmount, txn.balanceAmount);

      txn.balanceAmount -= deduct;
      txn.amountPaid += deduct;
      paymentAmount -= deduct;

      // Status Update Logic 
      if (txn.balanceAmount === 0) {
        txn.status = "Paid";
      } else if (txn.amountPaid > 0) {
        txn.status = "Partial";
      }

      await txn.save();
    }

    // Save payment record
    const payment = new Payment({
      customer,
      amount,
      date: date ? new Date(date) : new Date(),
      mode,
    });
    await payment.save();

    // Update customer’s totalDue
    customerData.totalDue -= amount;
    if (customerData.totalDue < 0) customerData.totalDue = 0;
    await customerData.save();

    res.status(201).json({
      success: true,
      payment,
      updatedCustomer: customerData,
      message: "Payment applied FIFO to transactions successfully",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: "Error creating payment",
    });
  }
};

export const createPaymentInstant = async (req, res) => {
  try {
    const { customer, amount, date, mode } = req.body;

    if (!customer || !amount || !mode) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    let paymentAmount = Number(amount);

    // Save payment record
    const payment = new Payment({
      customer,
      amount,
      date: date ? new Date(date) : new Date(),
      mode,
    });
    await payment.save();

    res.status(201).json({
      success: true,
      payment,
      message: "Payment added successfully",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: "Error creating payment",
    });
  }
};

// Get all payments with customer info
export const getPayments = async (req, res) => {
  try {
    const payments = await Payment.find().populate("customer", "name");
    return res.status(200).json({ success: true, payments });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// Update payment
export const updatePayment = async (req, res) => {
  try {
    const { customer, date, amount, mode } = req.body;
    const updatedPayment = await Payment.findByIdAndUpdate(
      req.params.id,
      { customer, date: new Date(date), amount, mode },
      { new: true }
    );
    if (!updatedPayment) return res.status(404).json({ success: false, error: "Payment not found" });
    return res.status(200).json({ success: true, payment: updatedPayment });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// Delete payment
export const deletePayment = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const payment = await Payment.findById(req.params.id).session(session);
    if (!payment) {
      await session.abortTransaction();
      return res.status(404).json({ success: false, error: "Payment not found" });
    }

    const paymentAmount = payment.amount;
    const customerId = payment.customer;

    // Restore customer totalDue
    await Customer.findByIdAndUpdate(
      customerId,
      { $inc: { totalDue: paymentAmount } },
      { session }
    );

    // Restore transaction balances 
    let amountToRestore = paymentAmount;

    const transactions = await Transaction.find({
      customerId: customerId,
      $or: [
        { status: "Paid" },
        { status: "Partial" }
      ]
    }).sort({ dueDate: -1 }).session(session);

    for (let txn of transactions) {
      if (amountToRestore <= 0) break;

      // Calculate how much was paid on this transaction
      const paidOnThisTxn = Math.min(amountToRestore, txn.amountPaid);

      if (paidOnThisTxn > 0) {
        txn.amountPaid -= paidOnThisTxn;
        txn.balanceAmount += paidOnThisTxn;
        amountToRestore -= paidOnThisTxn;

        if (txn.balanceAmount === txn.totalAmount) {
          txn.status = "Unpaid";
        } else if (txn.balanceAmount > 0) {
          txn.status = "Partial";
        }

        await txn.save({ session });
      }
    }

    // Delete the payment
    await Payment.findByIdAndDelete(req.params.id).session(session);

    await session.commitTransaction();
    return res.status(200).json({
      success: true,
      message: "Payment deleted and balances restored successfully"
    });

  } catch (error) {
    await session.abortTransaction();
    console.error("Error deleting payment:", error);
    return res.status(500).json({ success: false, error: error.message });
  } finally {
    session.endSession();
  }
};

export const getPaymentsByCustomer = async (req, res) => {
  try {
    const { customerId } = req.params;

    const payments = await Payment.find({ customer: customerId })
      .sort({ date: -1 });

    res.json({ success: true, payments });
  } catch (err) {
    console.error("Error fetching customer payments:", err);
    res.status(500).json({ success: false, error: "Server error" });
  }
};