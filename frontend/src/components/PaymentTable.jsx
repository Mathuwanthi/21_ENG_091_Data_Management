import React, { useState, useEffect } from "react";
import axios from "axios";
import API_BASE_URL from "../config";
import toast from "react-hot-toast";
import { FaEye, FaEdit, FaTrash, FaTimes, FaSearch, FaExclamationTriangle } from "react-icons/fa";

const PaymentTable = () => {
  const [payments, setPayments] = useState([]);
  const [filteredPayments, setFilteredPayments] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ customer: "", date: "", amount: "", mode: "cash" });
  const [customers, setCustomers] = useState([]);
  const [deletePaymentId, setDeletePaymentId] = useState(null);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/api/payments/get`);
      if (res.data.success) {
        setPayments(res.data.payments);
        setFilteredPayments(res.data.payments);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/customers/get`);
      if (res.data.success) setCustomers(res.data.customers);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchPayments();
    fetchCustomers();
  }, []);

  useEffect(() => {
    const filtered = payments.filter(payment => {
      const customerName = payment.customer?.name || payment.deletedCustomerName || "Unknown";
      return (
        customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.mode.toLowerCase().includes(searchTerm.toLowerCase())
      );
    });
    setFilteredPayments(filtered);
  }, [searchTerm, payments]);

  const handleView = (payment) => {
    setSelectedPayment(payment);
    setFormData({
      customer: payment.customer?._id || "",
      date: payment.date.split("T")[0],
      amount: payment.amount,
      mode: payment.mode,
    });
    setIsEditing(false);
  };

  const handleClose = () => {
    setSelectedPayment(null);
    setIsEditing(false);
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API_BASE_URL}/api/payments/delete/${id}`);
      toast.success("Payment deleted successfully!");
      setSelectedPayment(null);
      setDeletePaymentId(null);
      fetchPayments();
    } catch (err) {
      toast.error("Failed to delete payment");
      console.error(err);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`${API_BASE_URL}/api/payments/update/${selectedPayment._id}`, formData);
      toast.success("Payment updated successfully!");
      setSelectedPayment(null);
      setIsEditing(false);
      fetchPayments();
    } catch (err) {
      toast.error("Failed to update payment");
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-12">
        <div className="flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-black mb-4"></div>
            <p className="text-gray-600">Loading payments...</p>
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
            placeholder="Search by customer name or payment method..."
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
                Payment Date
              </th>
              <th className="py-4 px-6 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">
                Amount Paid
              </th>
              <th className="py-4 px-6 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">
                Method
              </th>
              <th className="py-4 px-6 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {filteredPayments.length > 0 ? (
              filteredPayments.map((p) => (
                <tr key={p._id} className="hover:bg-gray-50 transition-colors">
                  <td className="py-4 px-6">
                    <div className="font-semibold text-gray-900">
                      {p.customer?.name || p.deletedCustomerName || "Unknown"}
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="text-gray-600">
                      {new Date(p.date).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </div>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="font-bold text-green-600">
                      Rs {Number(p.amount).toLocaleString()}
                    </div>
                  </td>
                  <td className="py-4 px-6 text-center">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${p.mode === 'cash'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-blue-100 text-blue-800'
                      }`}>
                      {p.mode === 'cash' ? 'Cash' : 'Card'}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-center">
                    <button
                      onClick={() => handleView(p)}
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
                    <div className="text-4xl mb-2">💳</div>
                    <p className="text-lg font-medium">No payments found</p>
                    <p className="text-sm">Try adjusting your search criteria</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {filteredPayments.length > 0 && (
        <div className="p-4 bg-gray-50 border-t border-gray-100">
          <p className="text-sm text-gray-600 text-center">
            Showing <span className="font-semibold text-gray-900">{filteredPayments.length}</span> of <span className="font-semibold text-gray-900">{payments.length}</span> payments
          </p>
        </div>
      )}

      {/* Payment Details / Edit Modal */}
      {selectedPayment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl relative animate-fadeIn">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h2 className="text-2xl font-bold text-gray-900">
                {isEditing ? 'Edit Payment' : 'Payment Details'}
              </h2>
              <button
                onClick={handleClose}
                className="flex items-center justify-center w-10 h-10 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <FaTimes className="text-gray-500 text-xl" />
              </button>
            </div>

            <div className="p-6">
              {!isEditing ? (
                <div className="space-y-4">
                  <div className="p-4 bg-gray-50 rounded-xl">
                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Customer</p>
                    <p className="text-base font-semibold text-gray-900">
                      {selectedPayment.customer?.name || selectedPayment.deletedCustomerName || "Unknown"}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Date</p>
                      <p className="text-base font-semibold text-gray-900">
                        {new Date(selectedPayment.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </p>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Method</p>
                      <p className="text-base font-semibold text-gray-900 capitalize">
                        {selectedPayment.mode}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 bg-green-50 rounded-xl border border-green-100">
                    <p className="text-xs text-green-700 uppercase tracking-wider mb-1">Amount Paid</p>
                    <p className="text-2xl font-bold text-green-700">
                      Rs {Number(selectedPayment.amount).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex-1 flex items-center justify-center gap-2 bg-black text-white px-4 py-3 rounded-xl hover:bg-gray-800 transition-all font-semibold"
                    >
                      <FaEdit />
                      Edit Payment
                    </button>
                    <button
                      onClick={() => setDeletePaymentId(selectedPayment._id)}
                      className="flex-1 flex items-center justify-center gap-2 bg-red-600 text-white px-4 py-3 rounded-xl hover:bg-red-700 transition-all font-semibold"
                    >
                      <FaTrash />
                      Delete
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleEdit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Customer</label>
                    <select
                      value={formData.customer}
                      onChange={(e) => setFormData({ ...formData, customer: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition"
                    >
                      {customers.map((c) => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Payment Date</label>
                    <input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Amount</label>
                    <input
                      type="number"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Payment Method</label>
                    <select
                      value={formData.mode}
                      onChange={(e) => setFormData({ ...formData, mode: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition"
                    >
                      <option value="cash">Cash</option>
                      <option value="card">Card</option>
                    </select>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="flex-1 px-4 py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-black text-white px-4 py-3 rounded-xl font-semibold hover:bg-gray-800 transition"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletePaymentId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mx-auto mb-4">
              <FaExclamationTriangle className="text-red-600 text-2xl" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 text-center mb-2">Confirm Deletion</h3>
            <p className="text-gray-600 text-center mb-6">
              Are you sure you want to delete this payment? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeletePaymentId(null)}
                className="flex-1 px-4 py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={async () => { await handleDelete(deletePaymentId); }}
                className="flex-1 bg-red-600 text-white px-4 py-3 rounded-xl font-semibold hover:bg-red-700 transition"
              >
                Delete Payment
              </button>
            </div>
          </div>
        </div>
      )
      }
      <style jsx="true">{`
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
    </div >
  );
};
export default PaymentTable;