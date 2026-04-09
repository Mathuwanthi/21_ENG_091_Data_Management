import React, { useState, useEffect } from "react";
import axios from "axios";
import API_BASE_URL from "../config";
import PageLayout from "../components/PageLayout";
import { FaUser, FaSearch, FaHistory, FaMoneyBillWave, FaShoppingCart, FaUndo, FaCalendarAlt, FaReceipt } from "react-icons/fa";
import toast from "react-hot-toast";

const CustomerHistory = () => {
    const [customers, setCustomers] = useState([]);
    const [selectedCustomerId, setSelectedCustomerId] = useState(null);
    const [historyData, setHistoryData] = useState(null);
    const [loadingCustomers, setLoadingCustomers] = useState(true);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");

    // Fetch all customers for the sidebar list
    useEffect(() => {
        fetchCustomers();
    }, []);

    const fetchCustomers = async () => {
        try {
            const res = await axios.get(`${API_BASE_URL}/api/customers/get`);
            if (res.data.success) {
                setCustomers(res.data.customers);
            }
        } catch (error) {
            console.error("Error fetching customers:", error);
            toast.error("Failed to load customers");
        } finally {
            setLoadingCustomers(false);
        }
    };

    // Fetch history when a customer is selected
    useEffect(() => {
        if (selectedCustomerId) {
            fetchCustomerHistory(selectedCustomerId);
        }
    }, [selectedCustomerId]);

    const fetchCustomerHistory = async (id) => {
        setLoadingHistory(true);
        try {
            const res = await axios.get(`${API_BASE_URL}/api/customers/history/${id}`);
            if (res.data.success) {
                setHistoryData(res.data);
            }
        } catch (error) {
            console.error("Error fetching history:", error);
            toast.error("Failed to load customer history");
        } finally {
            setLoadingHistory(false);
        }
    };

    const filteredCustomers = customers.filter(c =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const formatCurrency = (amount) => {
        return `Rs. ${amount?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <PageLayout title="Customer Ledger" description="View complete history of purchases, payments, and returns.">
            <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-200px)]">

                {/* Customer List */}
                <div className="w-full lg:w-1/3 bg-white border border-gray-200 rounded-2xl shadow-sm flex flex-col overflow-hidden">
                    <div className="p-4 border-b border-gray-100 bg-gray-50">
                        <div className="relative">
                            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search customer..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-black/5"
                            />
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
                        {loadingCustomers ? (
                            <div className="text-center py-10 text-gray-400">Loading...</div>
                        ) : filteredCustomers.length === 0 ? (
                            <div className="text-center py-10 text-gray-400">No customers found</div>
                        ) : (
                            filteredCustomers.map(customer => (
                                <div
                                    key={customer._id}
                                    onClick={() => setSelectedCustomerId(customer._id)}
                                    className={`p-4 rounded-xl cursor-pointer transition-all border ${selectedCustomerId === customer._id
                                        ? "bg-black text-white border-black shadow-lg"
                                        : "bg-white text-gray-700 border-gray-100 hover:bg-gray-50 hover:border-gray-200"
                                        }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`p-2 rounded-lg ${selectedCustomerId === customer._id ? "bg-white/20" : "bg-gray-100"}`}>
                                            <FaUser className={selectedCustomerId === customer._id ? "text-white" : "text-gray-500"} />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-sm">{customer.name}</h3>
                                            <p className={`text-xs ${selectedCustomerId === customer._id ? "text-gray-300" : "text-gray-500"}`}>
                                                Due: {formatCurrency(customer.totalDue)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* History Details */}
                <div className="w-full lg:w-2/3 bg-white border border-gray-200 rounded-2xl shadow-sm flex flex-col overflow-hidden">
                    {!selectedCustomerId ? (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400">
                            <FaHistory className="text-6xl mb-4 opacity-20" />
                            <p>Select a customer to view their history</p>
                        </div>
                    ) : loadingHistory ? (
                        <div className="flex items-center justify-center h-full">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div>
                        </div>
                    ) : historyData ? (
                        <div className="flex flex-col h-full">
                            <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-900">{historyData.customer.name}</h2>
                                    <p className="text-sm text-gray-500">Customer ID: {historyData.customer.id}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm text-gray-500">Current Balance</p>
                                    <p className={`text-xl font-bold ${historyData.customer.totalDue > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                        {formatCurrency(historyData.customer.totalDue)}
                                    </p>
                                </div>
                            </div>

                            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-gray-50/50">
                                {historyData.history.length === 0 ? (
                                    <div className="text-center py-10 text-gray-500">No history available for this customer.</div>
                                ) : (
                                    <div className="relative border-l-2 border-gray-200 ml-3 space-y-8">
                                        {historyData.history.map((item, index) => (
                                            <div key={index} className="relative pl-8">
                                                <div className={`absolute -left-[9px] top-0 w-4 h-4 rounded-full border-2 border-white shadow-sm
                                                    ${item.type === 'Transaction' ? 'bg-red-500' :
                                                        item.type === 'Payment' ? 'bg-green-500' :
                                                            'bg-orange-500'}`}
                                                />

                                                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                                                    <div className="flex justify-between items-start mb-2">
                                                        <div className="flex items-center gap-2">
                                                            <span className={`px-2 py-1 rounded text-xs font-bold uppercase tracking-wider
                                                                ${item.type === 'Transaction' ? 'bg-red-50 text-red-600' :
                                                                    item.type === 'Payment' ? 'bg-green-50 text-green-600' :
                                                                        'bg-orange-50 text-orange-600'}`}>
                                                                {item.type}
                                                            </span>
                                                            <span className="text-xs text-gray-400 font-mono">
                                                                {formatDate(item.date)}
                                                            </span>
                                                        </div>
                                                        <span className={`font-bold ${item.type === 'Transaction' ? 'text-red-600' :
                                                            item.type === 'Payment' ? 'text-green-600' :
                                                                'text-orange-600'
                                                            }`}>
                                                            {item.type === 'Transaction' ? '-' : '+'} {formatCurrency(item.amount || item.totalAmount || item.totalRefundAmount)}
                                                        </span>
                                                    </div>

                                                    {/* Details per type */}
                                                    {item.type === 'Transaction' && (
                                                        <div className="mt-3 space-y-2">
                                                            <div className="flex items-center gap-2 text-sm text-gray-600">
                                                                <FaShoppingCart className="text-gray-400" />
                                                                <span>{item.items?.length || 0} Items Purchased</span>
                                                            </div>
                                                            <div className="pl-6 text-xs text-gray-500 space-y-1">
                                                                {item.items?.map((prod, idx) => (
                                                                    <div key={idx} className="flex justify-between">
                                                                        <span>• {prod.productId?.name || "Unknown Product"} (x{prod.quantity})</span>
                                                                        <span>{formatCurrency((prod.unitPrice || 0) * prod.quantity)}</span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {item.type === 'Payment' && (
                                                        <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                                                            <FaMoneyBillWave className="text-gray-400" />
                                                            <span>Paid via {item.mode || "Cash"}</span>
                                                        </div>
                                                    )}

                                                    {item.type === 'Return' && (
                                                        <div className="mt-3 space-y-2">
                                                            <div className="flex items-center gap-2 text-sm text-gray-600">
                                                                <FaUndo className="text-gray-400" />
                                                                <span>Items Returned</span>
                                                            </div>
                                                            <div className="pl-6 text-xs text-gray-500 space-y-1">
                                                                {item.items.map((retItem, idx) => (
                                                                    <div key={idx} className="flex justify-between">
                                                                        <span>• {retItem.productId?.name || "Product"} (x{retItem.quantity})</span>
                                                                        <span className={retItem.condition === 'Resellable' ? 'text-green-500' : 'text-red-500'}>
                                                                            {retItem.condition}
                                                                        </span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                            <div className="text-xs text-gray-400 mt-1 italic">
                                                                Reason: {item.items[0]?.reason || "N/A"}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : null}
                </div>
            </div>
        </PageLayout>
    );
};

export default CustomerHistory;
