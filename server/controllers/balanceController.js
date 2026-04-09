import Customer from "../models/Customer.js";
import Transaction from "../models/Transaction.js";
import Payment from "../models/Payment.js";
import Return from "../models/Return.js";


export const recalculateAllBalances = async (req, res) => {
    try {
        const customers = await Customer.find();
        let updatedCount = 0;

        for (const customer of customers) {
            // Get all transactions for this customer
            const transactions = await Transaction.find({ customerId: customer._id });

            // Get all payments for this customer
            const payments = await Payment.find({ customer: customer._id });

            // Get all returns for this customer
            const returns = await Return.find({ customerId: customer._id });

            // Calculate total from transactions (unpaid + partial balances)
            const totalFromTransactions = transactions.reduce((sum, txn) => {
                return sum + (txn.balanceAmount || 0);
            }, 0);

            // Calculate total payments made
            const totalPayments = payments.reduce((sum, payment) => {
                return sum + (payment.amount || 0);
            }, 0);

            // Calculate total refunds from returns
            const totalRefunds = returns.reduce((sum, ret) => {
                return sum + (ret.totalRefundAmount || 0);
            }, 0);

            // Final balance = transaction balances - payments - refunds
            const correctBalance = totalFromTransactions;

            if (customer.totalDue !== correctBalance) {
                customer.totalDue = correctBalance;
                await customer.save();
                updatedCount++;
            }
        }

        res.status(200).json({
            success: true,
            message: `Recalculated balances for ${customers.length} customers`,
            updatedCount,
            details: `${updatedCount} customers had their balances updated`
        });

    } catch (error) {
        console.error("Error recalculating balances:", error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};
