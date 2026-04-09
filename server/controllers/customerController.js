import Customer from "../models/Customer.js";
import Payment from "../models/Payment.js";
import Transaction from "../models/Transaction.js";
import Return from "../models/Return.js";
import mongoose from "mongoose";

// Create a new customer
const createCustomer = async (req, res) => {
  console.log("Received body:", req.body);

  try {
    const { name, phone, address, joined } = req.body;

    if (!name || !phone || !address || !joined) {
      return res.status(400).json({ success: false, error: "All fields are required" });
    }

    // Check if name already exists
    const existingCustomer = await Customer.findOne({ name: name.trim() });
    if (existingCustomer) {
      return res.status(400).json({ success: false, error: "Customer name already exists" });
    }

    // Convert joined to Date
    const joinedDate = new Date(joined);

    const customer = new Customer({
      name: name.trim(),
      phone,
      address,
      joined: joinedDate
    });

    await customer.save();

    return res.status(201).json({ success: true, customer });
  } catch (error) {
    console.error("Error creating customer:", error);
    if (error.code === 11000) {
      return res.status(400).json({ success: false, error: "Customer name must be unique" });
    }
    return res.status(500).json({ success: false, error: error.message });
  }
};

// Get all customers
const getCustomers = async (req, res) => {
  try {
    const customers = await Customer.find();
    console.log("Fetched all customers, count:", customers.length);
    return res.status(200).json({ success: true, customers });
  } catch (error) {
    console.error("Error fetching all customers:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
};

const getCustomerById = async (req, res) => {
  console.log("Received request for customer ID:", req.params.id);
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      console.log("Customer not found in DB for ID:", req.params.id);
      return res.status(404).json({ success: false, error: "Customer not found" });
    }
    console.log("Customer found:", customer);
    return res.status(200).json({ success: true, customer });
  } catch (error) {
    console.error("Error fetching customer:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

//Update Customer
const updateCustomer = async (req, res) => {
  try {
    const { name, phone, address, joined } = req.body;

    if (!name || !phone || !address || !joined) {
      return res.status(400).json({ success: false, error: "All fields are required" });
    }

    // Convert joined safely
    const joinedDate = new Date(joined);
    if (isNaN(joinedDate.getTime())) {
      return res.status(400).json({ success: false, error: "Invalid date format" });
    }

    // Check if another customer with same name exists
    const existing = await Customer.findOne({ name: name.trim(), _id: { $ne: req.params.id } });
    if (existing) {
      return res.status(400).json({ success: false, error: "Customer name already exists" });
    }

    const updatedCustomer = await Customer.findByIdAndUpdate(
      req.params.id,
      { name: name.trim(), phone, address, joined: joinedDate },
      { new: true }
    );

    if (!updatedCustomer)
      return res.status(404).json({ success: false, error: "Customer not found" });

    return res.status(200).json({ success: true, customer: updatedCustomer });
  } catch (error) {
    console.error("Error updating customer:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
};

// Delete a customer
const deleteCustomer = async (req, res) => {
  try {
    const customerId = req.params.id;
    console.log("Deleting customer:", customerId);
    const deletedPayments = await Payment.deleteMany({ customer: new mongoose.Types.ObjectId(customerId) });
    console.log("Deleted payments count:", deletedPayments.deletedCount);

    // Delete related payments first
    await Payment.deleteMany({ customer: new mongoose.Types.ObjectId(customerId) });

    // Delete related transactions
    const deletedTransactions = await Transaction.deleteMany({ customerId: customerId });
    console.log("Deleted transactions count:", deletedTransactions.deletedCount);


    // Then delete the customer
    await Customer.findByIdAndDelete(customerId);
    return res.status(200).json({ success: true, message: "Customer and related payments deleted successfully" });
  } catch (error) {
    console.error("Error deleting customer:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
};

const escapeRegExp = (string) => {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Check if a customer name exists 
const checkCustomerName = async (req, res) => {
  try {
    const name = (req.query.name || "").trim();
    if (!name) {
      return res.status(400).json({ success: false, error: "Name is required" });
    }

    const regex = new RegExp(`^${escapeRegExp(name)}$`, "i");
    const existing = await Customer.findOne({ name: regex });

    return res.status(200).json({ success: true, exists: !!existing });
  } catch (error) {
    console.error("Error checking customer name:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};


// Get Customer History
const getCustomerHistory = async (req, res) => {
  try {
    const customerId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
      return res.status(400).json({ success: false, error: "Invalid customer ID" });
    }

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({ success: false, error: "Customer not found" });
    }

    // Fetch all related data
    const transactions = await Transaction.find({ customerId })
      .populate("items.productId", "name")
      .sort({ date: -1 })
      .lean();

    const payments = await Payment.find({ customer: customerId }).sort({ date: -1 }).lean();

    const returns = await Return.find({ customerId })
      .populate("items.productId", "name")
      .sort({ date: -1 })
      .lean();

    const history = [
      ...transactions.map(t => ({ ...t, type: 'Transaction', date: new Date(t.date) })),
      ...payments.map(p => ({ ...p, type: 'Payment', date: new Date(p.date) })),
      ...returns.map(r => ({ ...r, type: 'Return', date: new Date(r.date) }))
    ];

    // Sort combined history by date 
    history.sort((a, b) => b.date - a.date);

    return res.status(200).json({
      success: true,
      customer: {
        id: customer._id,
        name: customer.name,
        totalDue: customer.totalDue
      },
      history
    });

  } catch (error) {
    console.error("Error fetching customer history:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
};

export { createCustomer, getCustomers, getCustomerById, updateCustomer, deleteCustomer, checkCustomerName, getCustomerHistory };