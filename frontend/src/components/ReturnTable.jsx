import React, { useState, useEffect } from "react";
import axios from "axios";
import API_BASE_URL from "../config";
import toast from "react-hot-toast";
import { FaEye, FaEdit, FaTrash, FaTimes, FaSearch, FaExclamationTriangle } from "react-icons/fa";

const ReturnTable = () => {
    const [returns, setReturns] = useState([]);
    const [filteredReturns, setFilteredReturns] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);
    const [selectedReturn, setSelectedReturn] = useState(null);
    const [deleteReturnId, setDeleteReturnId] = useState(null);

    const fetchReturns = async () => {
        try {
            setLoading(true);
            const res = await axios.get(`${API_BASE_URL}/api/returns/get`);
            if (res.data.success) {
                setReturns(res.data.returns);
                setFilteredReturns(res.data.returns);
            }
        } catch (err) {
            console.error(err);
            toast.error("Failed to load returns");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReturns();
    }, []);

    useEffect(() => {
        const filtered = returns.filter(ret => {
            const customerName = ret.customerId?.name || "Unknown";
            return customerName.toLowerCase().includes(searchTerm.toLowerCase());
        });
        setFilteredReturns(filtered);
    }, [searchTerm, returns]);

    const handleView = (returnDoc) => {
        setSelectedReturn(returnDoc);
    };

    const handleClose = () => {
        setSelectedReturn(null);
    };

    const handleDelete = async () => {
        try {
            await axios.delete(`${API_BASE_URL}/api/returns/delete/${deleteReturnId}`);
            toast.success("Return deleted successfully!");
            setSelectedReturn(null);
            setDeleteReturnId(null);
            fetchReturns();
        } catch (err) {
            toast.error("Failed to delete return");
            console.error(err);
        }
    };

    if (loading) {
        return (
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-12">
                <div className="flex items-center justify-center">
                    <div className="text-center">
                        <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-black mb-4"></div>
                        <p className="text-gray-600">Loading returns...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100">
                <div className="relative">
                    <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search by customer name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-300 text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-black focus:border-transparent outline-none transition"
                    />
                </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                            <th className="py-4 px-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                                Customer Name
                            </th>
                            <th className="py-4 px-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                                Return Date
                            </th>
                            <th className="py-4 px-6 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">
                                Items
                            </th>
                            <th className="py-4 px-6 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">
                                Refund Amount
                            </th>
                            <th className="py-4 px-6 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">
                                Actions
                            </th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                        {filteredReturns.length > 0 ? (
                            filteredReturns.map((ret) => (
                                <tr key={ret._id} className="hover:bg-gray-50 transition-colors">
                                    <td className="py-4 px-6">
                                        <div className="font-semibold text-gray-900">
                                            {ret.customerId?.name || "Unknown"}
                                        </div>
                                    </td>
                                    <td className="py-4 px-6">
                                        <div className="text-gray-600">
                                            {new Date(ret.date).toLocaleDateString('en-US', {
                                                year: 'numeric',
                                                month: 'short',
                                                day: 'numeric'
                                            })}
                                        </div>
                                    </td>
                                    <td className="py-4 px-6 text-center">
                                        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                                            {ret.items?.length || 0} items
                                        </span>
                                    </td>
                                    <td className="py-4 px-6 text-right">
                                        <div className="font-bold text-red-600">
                                            Rs {Number(ret.totalRefundAmount).toLocaleString()}
                                        </div>
                                    </td>
                                    <td className="py-4 px-6 text-center">
                                        <button
                                            onClick={() => handleView(ret)}
                                            className="inline-flex items-center gap-2 bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-all duration-300 font-medium text-sm shadow-md hover:shadow-lg"
                                        >
                                            <FaEye />
                                            View
                                        </button>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="5" className="text-center py-12">
                                    <div className="text-gray-400">
                                        <div className="text-4xl mb-2">📦</div>
                                        <p className="text-lg font-medium">No returns found</p>
                                        <p className="text-sm">Try adjusting your search criteria</p>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {filteredReturns.length > 0 && (
                <div className="p-4 bg-gray-50 border-t border-gray-100">
                    <p className="text-sm text-gray-600 text-center">
                        Showing <span className="font-semibold text-gray-900">{filteredReturns.length}</span> of <span className="font-semibold text-gray-900">{returns.length}</span> returns
                    </p>
                </div>
            )}

            {/* Return details modal */}
            {selectedReturn && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
                    <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl relative animate-fadeIn max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between p-6 border-b border-gray-100 sticky top-0 bg-white z-10">
                            <h2 className="text-2xl font-bold text-gray-900">
                                Return Details
                            </h2>
                            <button
                                onClick={handleClose}
                                className="flex items-center justify-center w-10 h-10 rounded-lg hover:bg-gray-100 transition-colors"
                            >
                                <FaTimes className="text-gray-500 text-xl" />
                            </button>
                        </div>

                        {/* Modal Content */}
                        <div className="p-6">
                            <div className="space-y-4">
                                <div className="p-4 bg-gray-50 rounded-xl">
                                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Customer</p>
                                    <p className="text-base font-semibold text-gray-900">
                                        {selectedReturn.customerId?.name || "Unknown"}
                                    </p>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-4 bg-gray-50 rounded-xl">
                                        <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Return Date</p>
                                        <p className="text-base font-semibold text-gray-900">
                                            {new Date(selectedReturn.date).toLocaleDateString('en-US', {
                                                year: 'numeric',
                                                month: 'long',
                                                day: 'numeric'
                                            })}
                                        </p>
                                    </div>

                                    <div className="p-4 bg-gray-50 rounded-xl">
                                        <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Transaction ID</p>
                                        <p className="text-base font-semibold text-gray-900 font-mono text-sm">
                                            {selectedReturn.transactionId?._id?.slice(-8) || "N/A"}
                                        </p>
                                    </div>
                                </div>

                                <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                                    <p className="text-xs text-blue-700 uppercase tracking-wider mb-3">Returned Items</p>
                                    <div className="space-y-2">
                                        {selectedReturn.items?.map((item, idx) => (
                                            <div key={idx} className="flex justify-between items-center bg-white p-3 rounded-lg">
                                                <div>
                                                    <p className="font-semibold text-gray-900">{item.productId?.name || "Unknown Product"}</p>
                                                    <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                                                    <p className="text-sm text-gray-600">Reason: {item.reason}</p>
                                                    <span className={`inline-block mt-1 px-2 py-1 rounded text-xs font-semibold ${item.condition === 'Resellable'
                                                        ? 'bg-green-100 text-green-800'
                                                        : 'bg-red-100 text-red-800'
                                                        }`}>
                                                        {item.condition}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="p-4 bg-red-50 rounded-xl border border-red-100">
                                    <p className="text-xs text-red-700 uppercase tracking-wider mb-1">Total Refund Amount</p>
                                    <p className="text-2xl font-bold text-red-700">
                                        Rs {Number(selectedReturn.totalRefundAmount).toLocaleString()}
                                    </p>
                                </div>

                                <div className="flex gap-3 pt-4">
                                    <button
                                        onClick={() => window.location.href = `/admin-dashboard/returns/edit/${selectedReturn._id}`}
                                        className="flex-1 flex items-center justify-center gap-2 bg-black text-white px-4 py-3 rounded-xl hover:bg-gray-800 transition-all font-semibold"
                                    >
                                        <FaEdit />
                                        Edit Return
                                    </button>
                                    <button
                                        onClick={() => setDeleteReturnId(selectedReturn._id)}
                                        className="flex-1 flex items-center justify-center gap-2 bg-red-600 text-white px-4 py-3 rounded-xl hover:bg-red-700 transition-all font-semibold"
                                    >
                                        <FaTrash />
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation */}
            {deleteReturnId && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
                    <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md">
                        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mx-auto mb-4">
                            <FaExclamationTriangle className="text-red-600 text-2xl" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 text-center mb-2">Confirm Deletion</h3>
                        <p className="text-gray-600 text-center mb-6">
                            Are you sure you want to delete this return? This will reverse the stock and balance adjustments. This action cannot be undone.
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setDeleteReturnId(null)}
                                className="flex-1 px-4 py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleDelete}
                                className="flex-1 bg-red-600 text-white px-4 py-3 rounded-xl font-semibold hover:bg-red-700 transition"
                            >
                                Delete Return
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }
      `}</style>
        </div>
    );
};

export default ReturnTable;
