import Return from "../models/Return.js";
import Transaction from "../models/Transaction.js";
import Customer from "../models/Customer.js";
import Product from "../models/Product.js";
import StockMovement from "../models/StockMovement.js";
import mongoose from "mongoose";

// Create a new return
const createReturn = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { transactionId, customerId, items, totalRefundAmount } = req.body;

        // Validate Transaction
        const transaction = await Transaction.findById(transactionId).session(session);
        if (!transaction) {
            throw new Error("Transaction not found");
        }

        // Create Return Record
        const newReturn = new Return({
            transactionId,
            customerId,
            items,
            totalRefundAmount
        });
        await newReturn.save({ session });


        const resellableItems = items.filter(item => item.condition === "Resellable");

        if (resellableItems.length > 0) {
            // Create batches for each resellable item
            for (const item of resellableItems) {
                const product = await Product.findById(item.productId).session(session);
                if (!product) {
                    throw new Error(`Product not found: ${item.productId}`);
                }

                // Count existing return batches to generate next batch number
                const returnBatchCount = product.batches.filter(b =>
                    b.batchId.startsWith("Return ")
                ).length;

                const batchId = `Return ${returnBatchCount + 1}`;

                // Add new batch for returned items
                product.batches.push({
                    batchId: batchId,
                    quantity: item.quantity,
                    expiryDate: null
                });

                await product.save({ session });
            }

            // Create a single stock movement record for all resellable items
            const movement = new StockMovement({
                customer: customerId,
                products: resellableItems.map(item => ({
                    product: item.productId,
                    returnRate: 0,
                    returnQuantity: item.quantity
                }))
            });
            await movement.save({ session });
        }

        if (totalRefundAmount > 0) {
            await Customer.findByIdAndUpdate(
                customerId,
                { $inc: { totalDue: -totalRefundAmount } },
                { session }
            );
        }

        await session.commitTransaction();
        res.status(201).json({ success: true, newReturn });

    } catch (error) {
        await session.abortTransaction();
        console.error("Error creating return:", error);
        res.status(500).json({ success: false, error: error.message });
    } finally {
        session.endSession();
    }
};

// Get all returns
const getReturns = async (req, res) => {
    try {
        const returns = await Return.find()
            .populate("customerId", "name")
            .populate("items.productId", "name")
            .sort({ date: -1 });
        res.status(200).json({ success: true, returns });
    } catch (error) {
        console.error("Error fetching returns:", error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Get customer's transactions eligible for return
const getCustomerTransactions = async (req, res) => {
    try {
        const { customerId } = req.params;

        const transactions = await Transaction.find({ customerId })
            .populate("items.productId", "name")
            .sort({ date: -1 })
            .lean();

        // For each transaction, calculate what's been returned
        const transactionsWithReturnInfo = await Promise.all(
            transactions.map(async (transaction) => {
                const returns = await Return.find({ transactionId: transaction._id }).lean();

                // Calculate returned quantities per product
                const returnedQuantities = {};
                returns.forEach(ret => {
                    ret.items.forEach(item => {
                        const productId = item.productId.toString();
                        returnedQuantities[productId] = (returnedQuantities[productId] || 0) + item.quantity;
                    });
                });

                // Add returnable quantity to each item
                const itemsWithReturnInfo = transaction.items.map(item => ({
                    ...item,
                    returnedQuantity: returnedQuantities[item.productId._id?.toString() || item.productId] || 0,
                    returnableQuantity: item.quantity - (returnedQuantities[item.productId._id?.toString() || item.productId] || 0)
                }));

                return {
                    ...transaction,
                    items: itemsWithReturnInfo,
                    hasReturnableItems: itemsWithReturnInfo.some(item => item.returnableQuantity > 0)
                };
            })
        );

        // Filter to only show transactions with returnable items
        const returnableTransactions = transactionsWithReturnInfo.filter(t => t.hasReturnableItems);

        res.status(200).json({ success: true, transactions: returnableTransactions });
    } catch (error) {
        console.error("Error fetching customer transactions:", error);
        res.status(500).json({ success: false, error: error.message });
    }
};

const getReturnById = async (req, res) => {
    try {
        const { id } = req.params;
        const returnDoc = await Return.findById(id)
            .populate("customerId", "name")
            .populate("transactionId")
            .populate("items.productId", "name");

        if (!returnDoc) {
            return res.status(404).json({ success: false, error: "Return not found" });
        }

        res.status(200).json({ success: true, return: returnDoc });
    } catch (error) {
        console.error("Error fetching return:", error);
        res.status(500).json({ success: false, error: error.message });
    }
};

// Update return
const updateReturn = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { id } = req.params;
        const { items, totalRefundAmount } = req.body;

        // Get the existing return
        const existingReturn = await Return.findById(id).session(session);
        if (!existingReturn) {
            throw new Error("Return not found");
        }

        // Reverse the old stock changes
        for (const item of existingReturn.items) {
            if (item.condition === "Resellable") {
                await Product.findByIdAndUpdate(
                    item.productId,
                    { $inc: { stock: -item.quantity } },
                    { session }
                );
            }
        }

        if (existingReturn.totalRefundAmount > 0) {
            await Customer.findByIdAndUpdate(
                existingReturn.customerId,
                { $inc: { totalDue: existingReturn.totalRefundAmount } },
                { session }
            );
        }

        // Apply new stock changes
        for (const item of items) {
            if (item.condition === "Resellable") {
                await Product.findByIdAndUpdate(
                    item.productId,
                    { $inc: { stock: item.quantity } },
                    { session }
                );
            }
        }

        if (totalRefundAmount > 0) {
            await Customer.findByIdAndUpdate(
                existingReturn.customerId,
                { $inc: { totalDue: -totalRefundAmount } },
                { session }
            );
        }

        // Update the return document
        existingReturn.items = items;
        existingReturn.totalRefundAmount = totalRefundAmount;
        await existingReturn.save({ session });

        await session.commitTransaction();
        res.status(200).json({ success: true, return: existingReturn });

    } catch (error) {
        await session.abortTransaction();
        console.error("Error updating return:", error);
        res.status(500).json({ success: false, error: error.message });
    } finally {
        session.endSession();
    }
};

// Delete return
const deleteReturn = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { id } = req.params;

        const returnDoc = await Return.findById(id).session(session);
        if (!returnDoc) {
            throw new Error("Return not found");
        }

        // Reverse stock changes
        for (const item of returnDoc.items) {
            if (item.condition === "Resellable") {
                await Product.findByIdAndUpdate(
                    item.productId,
                    { $inc: { stock: -item.quantity } },
                    { session }
                );
            }
        }

        if (returnDoc.totalRefundAmount > 0) {
            await Customer.findByIdAndUpdate(
                returnDoc.customerId,
                { $inc: { totalDue: returnDoc.totalRefundAmount } },
                { session }
            );
        }

        // Delete the return
        await Return.findByIdAndDelete(id).session(session);

        await session.commitTransaction();
        res.status(200).json({ success: true, message: "Return deleted successfully" });

    } catch (error) {
        await session.abortTransaction();
        console.error("Error deleting return:", error);
        res.status(500).json({ success: false, error: error.message });
    } finally {
        session.endSession();
    }
};

export { createReturn, getReturns, getCustomerTransactions, getReturnById, updateReturn, deleteReturn };
