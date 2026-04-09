import React, { useState, useEffect } from "react";
import axios from "axios";
import API_BASE_URL from "../config";
import toast from "react-hot-toast";
import { FaUser, FaCalendar, FaShoppingCart, FaTrash, FaPlus, FaArrowLeft, FaMoneyBillWave, FaCreditCard, FaBox } from "react-icons/fa";
import { useNavigate } from "react-router-dom";

const TransactionsForm = ({ onTransactionAdded }) => {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

  const [customerDue, setCustomerDue] = useState(0);
  const [productStock, setProductStock] = useState({});

  const [formData, setFormData] = useState({
    customerName: "",
    date: "",
    dueDate: "",
    status: "Paid",
    mode: "cash",
    items: [{ productId: "", qty: 1, unitPrice: 0 }],
    totalAmount: 0,
    amountPaid: 0,
  });

  const [loading, setLoading] = useState(false);
  const [stockErrors, setStockErrors] = useState({});

  // Fetch customers + products
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [custRes, prodRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/customers/get`),
          axios.get(`${API_BASE_URL}/api/products/get`)
        ]);

        if (custRes.data.success) setCustomers(custRes.data.customers);
        if (prodRes.data.success) {
          setProducts(prodRes.data.products);

          const stock = {};
          prodRes.data.products.forEach((p) => {
            stock[p._id] = p.batches.reduce((s, b) => s + b.quantity, 0);
          });
          setProductStock(stock);
        }
      } catch (error) {
        console.error("Fetch Error:", error);
      }
    };
    fetchData();
  }, []);

  // Fetch customer due when selected
  useEffect(() => {
    const customer = customers.find((c) => c.name === formData.customerName);
    setCustomerDue(customer ? customer.totalDue : 0);
  }, [formData.customerName, customers]);

  // Handle form input
  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "status" && value !== "Partial") {
      setFormData((prev) => ({ ...prev, mode: "cash", amountPaid: value === "Paid" ? prev.totalAmount : 0 }));
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Handle item change
  const handleItemChange = (index, field, value) => {
    const items = [...formData.items];
    items[index][field] = value;

    if (field === "productId") {
      const product = products.find((p) => p._id === value);
      items[index].unitPrice = product?.unitPrice || 0;
    }

    if (field === "qty") {
      const pid = items[index].productId;
      const available = productStock[pid] || 0;

      if (Number(value) > available) {
        setStockErrors((prev) => ({ ...prev, [index]: `Only ${available} in stock` }));
      } else {
        setStockErrors((prev) => ({ ...prev, [index]: "" }));
      }
    }

    setFormData((prev) => ({ ...prev, items }));
  };

  // Add item
  const handleAddItem = () => {
    setFormData((prev) => ({
      ...prev,
      items: [...prev.items, { productId: "", qty: 1, unitPrice: 0 }]
    }));
  };

  // Remove item
  const handleRemoveItem = (index) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  useEffect(() => {
    const total = formData.items.reduce((s, i) => s + i.qty * i.unitPrice, 0);
    setFormData((prev) => ({ ...prev, totalAmount: total }));
  }, [formData.items]);

  useEffect(() => {
    if (formData.status === "Paid") {
      setFormData((prev) => ({ ...prev, amountPaid: prev.totalAmount }));
    } else if (formData.status === "Unpaid") {
      setFormData((prev) => ({ ...prev, amountPaid: 0 }));
    }
  }, [formData.totalAmount, formData.status]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (Object.values(stockErrors).some((e) => e)) {
      toast.error("Fix stock errors first!");
      return;
    }

    const customer = customers.find((c) => c.name === formData.customerName);
    if (!customer) {
      toast.error("Select a valid customer");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        customerId: customer._id,
        items: formData.items.map((i) => ({
          productId: i.productId,
          quantity: Number(i.qty),
          unitPrice: Number(i.unitPrice)
        })),
        dueDate: formData.dueDate,
        status: formData.status,
        amountPaid:
          formData.status === "Partial"
            ? Number(formData.amountPaid)
            : formData.status === "Paid"
              ? formData.totalAmount
              : 0
      };

      await axios.post(`${API_BASE_URL}/api/transactions/add`, payload);

      if (formData.status === "Partial" && formData.amountPaid > 0) {
        const payPayload = {
          customer: customer._id,
          date: formData.date,
          amount: Number(formData.amountPaid),
          mode: formData.mode
        };

        await axios.post(`${API_BASE_URL}/api/payments/create/instant`, payPayload);
      }

      toast.success("Transaction recorded!");

      setFormData({
        customerName: "",
        date: "",
        dueDate: "",
        status: "Paid",
        mode: "cash",
        items: [{ productId: "", qty: 1, unitPrice: 0 }],
        totalAmount: 0,
        amountPaid: 0
      });

      onTransactionAdded();
    } catch (err) {
      toast.error(err.response?.data?.message || "Error saving transaction");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-7">
      <div className="flex items-start gap-4 pb-5 border-b border-gray-100">
        <button
          type="button"
          onClick={() => navigate("/admin-dashboard/transactions")}
          className="flex items-center justify-center w-11 h-11 rounded-xl bg-gray-100 hover:bg-gray-900 hover:text-white transition-all duration-300 group"
        >
          <FaArrowLeft className="text-gray-700 group-hover:text-white transition-colors" />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-1">Transaction Details</h2>
          <p className="text-sm text-gray-500">Create a new sales transaction with order items</p>
        </div>
      </div>

      {/* Customer Selection */}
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
          name="customerName"
          value={formData.customerName}
          onChange={handleChange}
          className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
          required
        >
          <option value="">Choose a customer</option>
          {customers.map((c) => (
            <option key={c._id} value={c.name}>{c.name}</option>
          ))}
        </select>

        {formData.customerName && (
          <div className="mt-3 p-4 bg-amber-50 border border-amber-100 rounded-xl">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700 font-medium">Current Outstanding:</span>
              <span className="text-lg font-bold text-amber-700">
                Rs {customerDue.toFixed(2)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Items Section */}
      <div className="pt-5 border-t border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <FaShoppingCart />
            Order Items
          </h3>
          <button
            type="button"
            onClick={handleAddItem}
            className="flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-black transition-colors"
          >
            <FaPlus className="text-xs" />
            Add Item
          </button>
        </div>

        <div className="space-y-4">
          {formData.items.map((item, index) => {
            const stock = productStock[item.productId] || 0;
            const hasError = stockErrors[index];

            return (
              <div
                key={index}
                className={`relative bg-gray-50 border-2 rounded-xl p-5 ${hasError ? 'border-red-300' : 'border-gray-200'
                  }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-gray-300">
                      <span className="text-sm font-bold text-gray-700">{index + 1}</span>
                    </div>
                    <span className="text-sm font-semibold text-gray-700">Item #{index + 1}</span>
                  </div>
                  {formData.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(index)}
                      className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-red-100 text-red-600 transition-colors"
                    >
                      <FaTrash />
                    </button>
                  )}
                </div>

                {/* Product Selection */}
                <div className="mb-4">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Product <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={item.productId}
                    onChange={(e) => handleItemChange(index, "productId", e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 text-gray-900 focus:border-black focus:ring-0 outline-none transition-all duration-300"
                    required
                  >
                    <option value="">Select Product</option>
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>

                  {item.productId && (
                    <div className="mt-2 flex items-center gap-2 text-xs">
                      <FaBox className="text-gray-500" />
                      <span className="text-gray-600">
                        Stock Available: <span className="font-semibold text-gray-900">{stock} units</span>
                      </span>
                    </div>
                  )}
                </div>

                {/* Quantity and Price */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Quantity <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={item.qty}
                      onChange={(e) => handleItemChange(index, "qty", e.target.value)}
                      className={`w-full px-4 py-3 rounded-xl border-2 text-gray-900 focus:ring-0 outline-none transition-all duration-300 ${hasError ? 'border-red-300 focus:border-red-500' : 'border-gray-200 focus:border-black'
                        }`}
                    />
                    {hasError && (
                      <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1">
                        <span>•</span> {stockErrors[index]}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Unit Price</label>
                    <input
                      type="number"
                      value={item.unitPrice}
                      readOnly
                      className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 text-gray-900 bg-gray-100 cursor-not-allowed"
                    />
                  </div>
                </div>

                {/* total Item */}
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Item Total:</span>
                    <span className="text-lg font-bold text-gray-900">
                      Rs {(item.qty * item.unitPrice).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Dates */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="group">
          <label className="block text-sm font-semibold text-gray-800 mb-2.5">
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
                <FaCalendar className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
              </div>
              <span>Transaction Date</span>
              <span className="text-red-500">*</span>
            </div>
          </label>
          <input
            type="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
            className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
            required
          />
        </div>

        <div className="group">
          <label className="block text-sm font-semibold text-gray-800 mb-2.5">
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
                <FaCalendar className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
              </div>
              <span>Due Date</span>
              <span className="text-red-500">*</span>
            </div>
          </label>
          <input
            type="date"
            name="dueDate"
            value={formData.dueDate}
            onChange={handleChange}
            className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
            required
          />
        </div>
      </div>

      {/* Payment Information */}
      <div className="pt-5 border-t border-gray-100">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Payment Information</h3>

        <div className="space-y-6">
          {/* Payment Status */}
          <div className="group">
            <label className="block text-sm font-semibold text-gray-800 mb-2.5">
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
                  <FaMoneyBillWave className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
                </div>
                <span>Payment Status</span>
                <span className="text-red-500">*</span>
              </div>
            </label>
            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
            >
              <option value="Paid">Paid</option>
              <option value="Partial">Partial</option>
              <option value="Unpaid">Unpaid</option>
            </select>
          </div>

          {/* Payment Mode (only for Partial) */}
          {formData.status === "Partial" && (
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
          )}

          {/* Amount paid and Balance */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-2.5">
                Amount Paid <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="amountPaid"
                value={
                  formData.status === "Paid"
                    ? formData.totalAmount
                    : formData.amountPaid
                }
                onChange={handleChange}
                readOnly={formData.status !== "Partial"}
                className={`w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 focus:border-black focus:ring-0 outline-none transition-all duration-300 ${formData.status !== "Partial" ? 'bg-gray-100 cursor-not-allowed' : 'hover:border-gray-300'
                  }`}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-2.5">Balance Due</label>
              <input
                type="number"
                readOnly
                value={
                  formData.totalAmount -
                  (formData.status === "Paid"
                    ? formData.totalAmount
                    : formData.amountPaid || 0)
                }
                className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 bg-gray-100 cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 p-6 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border-2 border-gray-200">
          <div className="flex items-center justify-between">
            <span className="text-base font-semibold text-gray-700">Total Amount:</span>
            <span className="text-3xl font-bold text-gray-900">
              Rs {formData.totalAmount.toLocaleString()}
            </span>
          </div>
        </div>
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
              <span>Creating Transaction...</span>
            </>
          ) : (
            <>
              <span>Create Transaction</span>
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

export default TransactionsForm;