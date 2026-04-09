import React, { useState, useEffect } from "react";
import axios from "axios";
import API_BASE_URL from "../config";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import PageLayout from "../components/PageLayout";
import { FaArrowLeft, FaArrowRight, FaCheck } from "react-icons/fa";

const AddReturn = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [customers, setCustomers] = useState([]);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [transactions, setTransactions] = useState([]);
    const [selectedTransaction, setSelectedTransaction] = useState(null);
    const [returnItems, setReturnItems] = useState([]);
    const [loading, setLoading] = useState(false);

    // Fetch customers 
    useEffect(() => {
        const fetchCustomers = async () => {
            try {
                const res = await axios.get(`${API_BASE_URL}/api/customers/get`);
                if (res.data.success) {
                    setCustomers(res.data.customers);
                }
            } catch (err) {
                console.error(err);
                toast.error("Failed to load customers");
            }
        };
        fetchCustomers();
    }, []);

    // Fetch customer transactions when customer is selected
    const handleCustomerSelect = async (customerId) => {
        const customer = customers.find(c => c._id === customerId);
        setSelectedCustomer(customer);

        try {
            setLoading(true);
            const res = await axios.get(`${API_BASE_URL}/api/returns/customer/${customerId}/transactions`);
            if (res.data.success) {
                setTransactions(res.data.transactions);
                if (res.data.transactions.length === 0) {
                    toast.error("This customer has no returnable transactions");
                } else {
                    setStep(2);
                }
            }
        } catch (err) {
            console.error(err);
            toast.error("Failed to load customer transactions");
        } finally {
            setLoading(false);
        }
    };

    // Handle transaction selection
    const handleTransactionSelect = (transaction) => {
        setSelectedTransaction(transaction);

        // Initialize return items with all returnable items
        const items = transaction.items
            .filter(item => item.returnableQuantity > 0)
            .map(item => ({
                productId: item.productId._id || item.productId,
                productName: item.productId.name || "Unknown",
                purchasedQuantity: item.quantity,
                returnedQuantity: item.returnedQuantity || 0,
                returnableQuantity: item.returnableQuantity,
                unitPrice: item.unitPrice,
                returnQuantity: 0,
                reason: "",
                condition: "Resellable",
                refundAmount: 0
            }));

        setReturnItems(items);
        setStep(3);
    };

    // Update return item
    const updateReturnItem = (index, field, value) => {
        const updated = [...returnItems];
        updated[index][field] = value;

        if (field === "returnQuantity") {
            const qty = parseInt(value) || 0;
            updated[index].refundAmount = qty * updated[index].unitPrice;
        }

        setReturnItems(updated);
    };

    // Calculate total refund
    const calculateTotalRefund = () => {
        return returnItems.reduce((sum, item) => sum + (item.refundAmount || 0), 0);
    };

    const handleSubmit = async () => {
        const itemsToReturn = returnItems.filter(item => item.returnQuantity > 0);

        if (itemsToReturn.length === 0) {
            toast.error("Please select at least one item to return");
            return;
        }

        const missingReason = itemsToReturn.some(item => !item.reason);
        if (missingReason) {
            toast.error("Please provide a reason for all returned items");
            return;
        }

        // Check quantities
        const invalidQuantity = itemsToReturn.some(item =>
            item.returnQuantity > item.returnableQuantity || item.returnQuantity <= 0
        );
        if (invalidQuantity) {
            toast.error("Invalid return quantities");
            return;
        }

        try {
            setLoading(true);

            const payload = {
                transactionId: selectedTransaction._id,
                customerId: selectedCustomer._id,
                items: itemsToReturn.map(item => ({
                    productId: item.productId,
                    quantity: item.returnQuantity,
                    reason: item.reason,
                    condition: item.condition
                })),
                totalRefundAmount: calculateTotalRefund()
            };

            const res = await axios.post(`${API_BASE_URL}/api/returns/create`, payload);

            if (res.data.success) {
                toast.success("Return created successfully!");
                navigate("/admin-dashboard/returns");
            }
        } catch (err) {
            console.error(err);
            toast.error(err.response?.data?.error || "Failed to create return");
        } finally {
            setLoading(false);
        }
    };

    return (
        <PageLayout
            title="Add Return"
            description="Process customer returns with multi-step workflow"
        >
            <div className="max-w-4xl mx-auto">
                <div className="mb-8">
                    <div className="flex items-center justify-between">
                        {[
                            { num: 1, label: "Select Customer" },
                            { num: 2, label: "Select Transaction" },
                            { num: 3, label: "Select Items" },
                            { num: 4, label: "Review & Submit" }
                        ].map((s, idx) => (
                            <React.Fragment key={s.num}>
                                <div className="flex flex-col items-center">
                                    <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg transition-all ${step >= s.num
                                        ? 'bg-black text-white'
                                        : 'bg-gray-200 text-gray-500'
                                        }`}>
                                        {step > s.num ? <FaCheck /> : s.num}
                                    </div>
                                    <p className={`mt-2 text-sm font-medium ${step >= s.num ? 'text-gray-900' : 'text-gray-500'
                                        }`}>
                                        {s.label}
                                    </p>
                                </div>
                                {idx < 3 && (
                                    <div className={`flex-1 h-1 mx-4 rounded transition-all ${step > s.num ? 'bg-black' : 'bg-gray-200'
                                        }`} />
                                )}
                            </React.Fragment>
                        ))}
                    </div>
                </div>

                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
                    {/* Select Customer */}
                    {step === 1 && (
                        <div>
                            <h3 className="text-2xl font-bold text-gray-900 mb-6">Select Customer</h3>
                            <div className="space-y-3">
                                {customers.map(customer => (
                                    <button
                                        key={customer._id}
                                        onClick={() => handleCustomerSelect(customer._id)}
                                        disabled={loading}
                                        className="w-full p-4 rounded-xl border-2 border-gray-200 hover:border-black hover:bg-gray-50 transition-all text-left disabled:opacity-50"
                                    >
                                        <div className="flex justify-between items-center">
                                            <div>
                                                <p className="font-semibold text-gray-900">{customer.name}</p>
                                                <p className="text-sm text-gray-600">Phone: {customer.phone}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-sm text-gray-600">Outstanding Balance</p>
                                                <p className={`font-bold ${customer.totalDue > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                                    Rs {customer.totalDue?.toLocaleString() || 0}
                                                </p>
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Select Transaction */}
                    {step === 2 && (
                        <div>
                            <h3 className="text-2xl font-bold text-gray-900 mb-2">Select Transaction</h3>
                            <p className="text-gray-600 mb-6">Customer: <span className="font-semibold">{selectedCustomer?.name}</span></p>

                            <div className="space-y-3">
                                {transactions.map(transaction => (
                                    <button
                                        key={transaction._id}
                                        onClick={() => handleTransactionSelect(transaction)}
                                        className="w-full p-4 rounded-xl border-2 border-gray-200 hover:border-black hover:bg-gray-50 transition-all text-left"
                                    >
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <p className="font-semibold text-gray-900">
                                                    Transaction #{transaction._id.slice(-8)}
                                                </p>
                                                <p className="text-sm text-gray-600">
                                                    {new Date(transaction.date).toLocaleDateString('en-US', {
                                                        year: 'numeric',
                                                        month: 'long',
                                                        day: 'numeric'
                                                    })}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-bold text-gray-900">Rs {transaction.totalAmount?.toLocaleString()}</p>
                                                <p className="text-sm text-gray-600">{transaction.items.length} items</p>
                                            </div>
                                        </div>
                                        <div className="mt-3 pt-3 border-t border-gray-100">
                                            <p className="text-xs text-gray-500 mb-2">Returnable Items:</p>
                                            <div className="flex flex-wrap gap-2">
                                                {transaction.items
                                                    .filter(item => item.returnableQuantity > 0)
                                                    .map((item, idx) => (
                                                        <span key={idx} className="inline-block px-2 py-1 bg-green-100 text-green-800 rounded text-xs">
                                                            {item.productId.name} ({item.returnableQuantity})
                                                        </span>
                                                    ))}
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>

                            <button
                                onClick={() => setStep(1)}
                                className="mt-6 flex items-center gap-2 text-gray-600 hover:text-black transition"
                            >
                                <FaArrowLeft /> Back to Customer Selection
                            </button>
                        </div>
                    )}

                    {/* Select Items */}
                    {step === 3 && (
                        <div>
                            <h3 className="text-2xl font-bold text-gray-900 mb-2">Select Items to Return</h3>
                            <p className="text-gray-600 mb-6">
                                Transaction #{selectedTransaction?._id.slice(-8)} - {selectedCustomer?.name}
                            </p>

                            <div className="space-y-4">
                                {returnItems.map((item, index) => (
                                    <div key={index} className="p-4 rounded-xl border-2 border-gray-200">
                                        <div className="flex justify-between items-start mb-4">
                                            <div>
                                                <p className="font-semibold text-gray-900">{item.productName}</p>
                                                <p className="text-sm text-gray-600">
                                                    Purchased: {item.purchasedQuantity} |
                                                    Already Returned: {item.returnedQuantity} |
                                                    Available: {item.returnableQuantity}
                                                </p>
                                                <p className="text-sm text-gray-600">Unit Price: Rs {item.unitPrice}</p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                    Quantity to Return
                                                </label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max={item.returnableQuantity}
                                                    value={item.returnQuantity}
                                                    onChange={(e) => updateReturnItem(index, "returnQuantity", e.target.value)}
                                                    className="w-full px-4 py-2 rounded-lg border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                    Condition
                                                </label>
                                                <select
                                                    value={item.condition}
                                                    onChange={(e) => updateReturnItem(index, "condition", e.target.value)}
                                                    className="w-full px-4 py-2 rounded-lg border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition"
                                                >
                                                    <option value="Resellable">Resellable</option>
                                                    <option value="Damaged">Damaged</option>
                                                </select>
                                            </div>

                                            <div className="col-span-2">
                                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                    Reason for Return
                                                </label>
                                                <select
                                                    value={item.reason}
                                                    onChange={(e) => updateReturnItem(index, "reason", e.target.value)}
                                                    className="w-full px-4 py-2 rounded-lg border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition"
                                                >
                                                    <option value="">Select reason...</option>
                                                    <option value="Defective">Defective</option>
                                                    <option value="Wrong Item">Wrong Item</option>
                                                    <option value="Customer Request">Customer Request</option>
                                                    <option value="Damaged in Transit">Damaged in Transit</option>
                                                    <option value="Expired">Expired</option>
                                                    <option value="Other">Other</option>
                                                </select>
                                            </div>

                                            <div className="col-span-2">
                                                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                                                    <span className="text-sm font-semibold text-gray-700">Refund Amount:</span>
                                                    <span className="text-lg font-bold text-gray-900">
                                                        Rs {item.refundAmount.toLocaleString()}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="flex gap-4 mt-6">
                                <button
                                    onClick={() => setStep(2)}
                                    className="flex items-center gap-2 px-6 py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition"
                                >
                                    <FaArrowLeft /> Back
                                </button>
                                <button
                                    onClick={() => setStep(4)}
                                    className="flex-1 flex items-center justify-center gap-2 bg-black text-white px-6 py-3 rounded-xl font-semibold hover:bg-gray-800 transition"
                                >
                                    Review <FaArrowRight />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Review & Submit */}
                    {step === 4 && (
                        <div>
                            <h3 className="text-2xl font-bold text-gray-900 mb-6">Review & Submit</h3>

                            <div className="space-y-4 mb-6">
                                <div className="p-4 bg-gray-50 rounded-xl">
                                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Customer</p>
                                    <p className="text-base font-semibold text-gray-900">{selectedCustomer?.name}</p>
                                </div>

                                <div className="p-4 bg-gray-50 rounded-xl">
                                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Transaction</p>
                                    <p className="text-base font-semibold text-gray-900">
                                        #{selectedTransaction?._id.slice(-8)}
                                    </p>
                                </div>

                                <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                                    <p className="text-xs text-blue-700 uppercase tracking-wider mb-3">Items to Return</p>
                                    <div className="space-y-2">
                                        {returnItems
                                            .filter(item => item.returnQuantity > 0)
                                            .map((item, idx) => (
                                                <div key={idx} className="flex justify-between items-center bg-white p-3 rounded-lg">
                                                    <div>
                                                        <p className="font-semibold text-gray-900">{item.productName}</p>
                                                        <p className="text-sm text-gray-600">
                                                            Qty: {item.returnQuantity} | Reason: {item.reason} | {item.condition}
                                                        </p>
                                                    </div>
                                                    <p className="font-bold text-gray-900">Rs {item.refundAmount.toLocaleString()}</p>
                                                </div>
                                            ))}
                                    </div>
                                </div>

                                <div className="p-4 bg-red-50 rounded-xl border border-red-100">
                                    <p className="text-xs text-red-700 uppercase tracking-wider mb-1">Total Refund Amount</p>
                                    <p className="text-2xl font-bold text-red-700">
                                        Rs {calculateTotalRefund().toLocaleString()}
                                    </p>
                                    <p className="text-sm text-gray-600 mt-2">
                                        This amount will be deducted from the customer's outstanding balance
                                    </p>
                                </div>
                            </div>

                            <div className="flex gap-4">
                                <button
                                    onClick={() => setStep(3)}
                                    className="flex items-center gap-2 px-6 py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition"
                                >
                                    <FaArrowLeft /> Back
                                </button>
                                <button
                                    onClick={handleSubmit}
                                    disabled={loading}
                                    className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-green-700 transition disabled:opacity-50"
                                >
                                    {loading ? "Processing..." : (
                                        <>
                                            <FaCheck /> Submit Return
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </PageLayout>
    );
};

export default AddReturn;
