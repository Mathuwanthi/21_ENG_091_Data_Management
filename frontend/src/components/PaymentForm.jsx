import React, { useState, useEffect } from "react";
import axios from "axios";
import API_BASE_URL from "../config";
import toast from "react-hot-toast";
import { FaUser, FaCalendar, FaMoneyBillWave, FaCreditCard, FaArrowLeft } from "react-icons/fa";
import { useNavigate } from "react-router-dom";

const PaymentForm = ({ onPaymentAdded }) => {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [selectedCustomerDue, setSelectedCustomerDue] = useState(0);

  const [formData, setFormData] = useState({
    customer: "",
    date: "",
    amount: "",
    mode: "cash",
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/api/customers/get`);
        if (res.data.success) setCustomers(res.data.customers);
      } catch (err) {
        console.error(err);
      }
    };
    fetchCustomers();
  }, []);

  const handleCustomerChange = (e) => {
    const customerId = e.target.value;
    const customer = customers.find((c) => c._id === customerId);
    setSelectedCustomerDue(customer?.totalDue || 0);

    setFormData({ ...formData, customer: customerId });
  };

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Validation
    if (Number(formData.amount) <= 0) {
      toast.error("Payment amount must be greater than zero.");
      setLoading(false);
      return;
    }

    if (Number(formData.amount) > selectedCustomerDue) {
      toast.error("Payment cannot exceed total due.");
      setLoading(false);
      return;
    }

    try {
      const res = await axios.post(`${API_BASE_URL}/api/payments/create`, formData);

      if (res.data.success) {
        toast.success("Payment added successfully!");
        setFormData({ customer: "", date: "", amount: "", mode: "cash" });
        setSelectedCustomerDue(0);
        onPaymentAdded();
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || "Error adding payment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-7">
      <div className="flex items-start gap-4 pb-5 border-b border-gray-100">
        <button
          type="button"
          onClick={() => navigate("/admin-dashboard/payments")}
          className="flex items-center justify-center w-11 h-11 rounded-xl bg-gray-100 hover:bg-gray-900 hover:text-white transition-all duration-300 group"
        >
          <FaArrowLeft className="text-gray-700 group-hover:text-white transition-colors" />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-1">Payment Information</h2>
          <p className="text-sm text-gray-500">Record a payment transaction from a customer</p>
        </div>
      </div>

      {/* Customer selection */}
      <div className="group">
        <label className="block text-sm font-semibold text-gray-800 mb-2.5">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
              <FaUser className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
            </div>
            <span>Select Customer</span>
            <span className="text-red-500">*</span>
          </div>
        </label>
        <select
          name="customer"
          value={formData.customer}
          onChange={handleCustomerChange}
          required
          className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
        >
          <option value="">Choose a customer</option>
          {customers.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>

        {/* Customer due amount */}
        {formData.customer && (
          <div className="mt-3 p-4 bg-red-50 border border-red-100 rounded-xl">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700 font-medium">Outstanding Balance:</span>
              <span className="text-lg font-bold text-red-600">
                Rs {selectedCustomerDue.toLocaleString()}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {/* Payment Date */}
        <div className="group">
          <label className="block text-sm font-semibold text-gray-800 mb-2.5">
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
                <FaCalendar className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
              </div>
              <span>Payment Date</span>
              <span className="text-red-500">*</span>
            </div>
          </label>
          <input
            type="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
            required
            className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
          />
        </div>

        {/* Amount */}
        <div className="group">
          <label className="block text-sm font-semibold text-gray-800 mb-2.5">
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
                <FaMoneyBillWave className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
              </div>
              <span>Payment Amount</span>
              <span className="text-red-500">*</span>
            </div>
          </label>
          <input
            type="number"
            name="amount"
            value={formData.amount}
            onChange={handleChange}
            required
            min="1"
            max={selectedCustomerDue}
            placeholder="e.g., 50000"
            className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
          />
        </div>
      </div>

      {/* Payment Mode */}
      <div className="group">
        <label className="block text-sm font-semibold text-gray-800 mb-2.5">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
              <FaCreditCard className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
            </div>
            <span>Payment Method</span>
            <span className="text-red-500">*</span>
          </div>
        </label>
        <select
          name="mode"
          value={formData.mode}
          onChange={handleChange}
          className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
        >
          <option value="cash">Cash</option>
          <option value="card">Card</option>
        </select>
      </div>

      <div className="pt-5 border-t border-gray-100">
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-gray-900 to-black text-white py-4 px-6 rounded-xl font-semibold hover:from-black hover:to-gray-900 transition-all duration-300 shadow-lg hover:shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-lg hover:scale-[1.02] flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>Recording Payment...</span>
            </>
          ) : (
            <>
              <span>Record Payment</span>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </>
          )}
        </button>

        <p className="text-xs text-gray-500 text-center mt-4">
          Fields marked with <span className="text-red-500 font-semibold">*</span> are required
        </p>
      </div>
    </form>
  );
};

export default PaymentForm;