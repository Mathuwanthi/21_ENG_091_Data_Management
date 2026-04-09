import React, { useState } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config.js';
import toast from 'react-hot-toast';
import { FaUser, FaPhone, FaMapMarkerAlt, FaCalendar, FaCheckCircle, FaTimesCircle, FaSpinner } from 'react-icons/fa';

const CustomerForm = ({ onCustomerAdded }) => {
  const [formData, setFormData] = useState({ name: '', phone: '', address: '', joined: '' });
  const [loading, setLoading] = useState(false);
  const [nameChecking, setNameChecking] = useState(false);
  const [nameExists, setNameExists] = useState(false);
  const [nameError, setNameError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (name === "name") {
      setNameExists(false);
      setNameError("");
    }
  };

  const validateName = async () => {
    const nameValue = formData.name?.trim();
    if (!nameValue) {
      setNameError("Name is required");
      setNameExists(false);
      return;
    }
    try {
      setNameChecking(true);
      setNameError("");
      const res = await axios.get(`${API_BASE_URL}/api/customers/check-name`, { params: { name: nameValue } });
      if (res.data && res.data.success) {
        setNameExists(res.data.exists);
      } else {
        setNameError("Could not validate name");
        setNameExists(false);
      }
    } catch (err) {
      console.error("Name check error:", err);
      setNameError("Validation failed");
      setNameExists(false);
    } finally {
      setNameChecking(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setNameError("Name is required");
      return;
    }
    if (nameExists) {
      setNameError("Customer name already exists");
      return;
    }
    setLoading(true);
    try {
      const payload = { ...formData };
      const res = await axios.post(`${API_BASE_URL}/api/customers/create`, payload);
      if (res.data.success) {
        toast.success("Customer added successfully!");
        setFormData({ name: '', phone: '', address: '', joined: '' });
        setNameExists(false);
        setNameError("");
        onCustomerAdded();
      }
    } catch (err) {
      console.error("Error adding customer:", err.response?.data || err.message);
      toast.error(err.response?.data?.error || "Error adding customer");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-7"
    >
      <div className="pb-5 border-b border-gray-100">
        <h2 className="text-2xl font-bold text-gray-900 mb-1">Customer Information</h2>
        <p className="text-sm text-gray-500">Enter the customer details to register them in the system</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {/* Customer name */}
        <div className="relative group">
          <label className="block text-sm font-semibold text-gray-800 mb-2.5">
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
                <FaUser className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
              </div>
              <span>Customer Name</span>
              <span className="text-red-500">*</span>
            </div>
          </label>
          <div className="relative">
            <input
              type="text"
              name="name"
              placeholder="e.g., John Distributors Ltd."
              value={formData.name}
              onChange={handleChange}
              onBlur={validateName}
              required
              className={`w-full px-5 py-3.5 pr-12 rounded-xl border-2 ${nameError || nameExists
                  ? 'border-red-300 focus:border-red-500'
                  : formData.name.trim() && !nameChecking
                    ? 'border-green-300 focus:border-green-500'
                    : 'border-gray-200 focus:border-black'
                } text-gray-900 placeholder-gray-400 focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300`}
            />
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center">
              {nameChecking ? (
                <FaSpinner className="text-gray-400 animate-spin" />
              ) : nameError || nameExists ? (
                <FaTimesCircle className="text-red-500 text-lg" />
              ) : formData.name.trim() !== "" ? (
                <FaCheckCircle className="text-green-500 text-lg" />
              ) : null}
            </div>
          </div>
          {nameError ? (
            <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1">
              <span>•</span> {nameError}
            </p>
          ) : nameExists ? (
            <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1">
              <span>•</span> This name is already taken
            </p>
          ) : null}
        </div>

        {/* Phone number */}
        <div className="group">
          <label className="block text-sm font-semibold text-gray-800 mb-2.5">
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
                <FaPhone className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
              </div>
              <span>Phone Number</span>
              <span className="text-red-500">*</span>
            </div>
          </label>
          <input
            type="text"
            name="phone"
            placeholder="e.g., +94 77 123 4567"
            value={formData.phone}
            onChange={handleChange}
            required
            className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
          />
        </div>
      </div>

      {/* Address */}
      <div className="group">
        <label className="block text-sm font-semibold text-gray-800 mb-2.5">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
              <FaMapMarkerAlt className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
            </div>
            <span>Business Address</span>
            <span className="text-red-500">*</span>
          </div>
        </label>
        <textarea
          name="address"
          placeholder="Enter complete business address with city and postal code"
          value={formData.address}
          onChange={handleChange}
          required
          className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300 resize-none"
          rows={4}
        />
      </div>

      {/* Joined date*/}
      <div className="group">
        <label className="block text-sm font-semibold text-gray-800 mb-2.5">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
              <FaCalendar className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
            </div>
            <span>Registration Date</span>
            <span className="text-red-500">*</span>
          </div>
        </label>
        <input
          type="date"
          name="joined"
          value={formData.joined}
          onChange={handleChange}
          required
          className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
        />
      </div>

      <div className="pt-5 border-t border-gray-100">
        <button
          type="submit"
          className="w-full bg-gradient-to-r from-gray-900 to-black text-white py-4 px-6 rounded-xl font-semibold hover:from-black hover:to-gray-900 transition-all duration-300 shadow-lg hover:shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-lg hover:scale-[1.02] flex items-center justify-center gap-2"
          disabled={loading || nameChecking || nameExists}
        >
          {loading ? (
            <>
              <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>Saving Customer...</span>
            </>
          ) : (
            <>
              <span>Add Customer</span>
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

export default CustomerForm;