import React, { useState, useEffect } from "react";
import axios from "axios";
import API_BASE_URL from "../config.js";
import toast from "react-hot-toast";
import { FaUser, FaBox, FaMoneyBillWave, FaPlus, FaTimes, FaArrowLeft, FaUndo } from "react-icons/fa";
import { useNavigate } from "react-router-dom";

const StockMovementForm = ({ onStockAdded }) => {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [productItems, setProductItems] = useState([
    { productId: "", returnRate: "", returnQuantity: "" },
  ]);
  const [customerId, setCustomerId] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [custRes, prodRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/customers/get`),
          axios.get(`${API_BASE_URL}/api/products/get`),
        ]);

        if (custRes.data.success) setCustomers(custRes.data.customers);
        if (prodRes.data.success) setProducts(prodRes.data.products);
      } catch (err) {
        console.error(err);
        toast.error("Failed to load customers or products");
      }
    };
    fetchData();
  }, []);

  const addProductItem = () => {
    setProductItems([
      ...productItems,
      { productId: "", returnRate: "", returnQuantity: "" },
    ]);
  };

  const removeProductItem = (index) => {
    const items = [...productItems];
    items.splice(index, 1);
    setProductItems(items);
  };

  const handleProductChange = (index, e) => {
    const { name, value } = e.target;
    const items = [...productItems];
    items[index][name] = value;
    setProductItems(items);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!customerId) return toast.error("Please select a customer");

    for (let i = 0; i < productItems.length; i++) {
      const item = productItems[i];
      if (!item.productId) return toast.error(`Select a product for row ${i + 1}`);
      if (!item.returnRate || Number(item.returnRate) <= 0)
        return toast.error(`Enter valid return rate for row ${i + 1}`);
      if (!item.returnQuantity || Number(item.returnQuantity) <= 0)
        return toast.error(`Enter valid return quantity for row ${i + 1}`);
    }

    setLoading(true);

    try {
      const payload = {
        customerId,
        products: productItems.map((item) => ({
          product: item.productId,
          returnRate: Number(item.returnRate),
          returnQuantity: Number(item.returnQuantity),
        })),
      };

      const res = await axios.post(
        `${API_BASE_URL}/api/stock-movements/create-multiple`,
        payload
      );

      if (res.data.success) {
        toast.success("Stock movement added successfully!");
        setCustomerId("");
        setProductItems([{ productId: "", returnRate: "", returnQuantity: "" }]);
        if (onStockAdded) onStockAdded();
      } else {
        toast.error(res.data.error || "Failed to add stock movement");
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || "Error adding stock movement");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-7">
      <div className="flex items-start gap-4 pb-5 border-b border-gray-100">
        <button
          type="button"
          onClick={() => navigate("/admin-dashboard/stock-movements")}
          className="flex items-center justify-center w-11 h-11 rounded-xl bg-gray-100 hover:bg-gray-900 hover:text-white transition-all duration-300 group"
        >
          <FaArrowLeft className="text-gray-700 group-hover:text-white transition-colors" />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-1">Stock Return Details</h2>
          <p className="text-sm text-gray-500">Record product returns from customer</p>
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
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
          required
          className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
        >
          <option value="">Choose a customer</option>
          {customers.map((cust) => (
            <option key={cust._id} value={cust._id}>
              {cust.name}
            </option>
          ))}
        </select>
      </div>

      {/* Product Items */}
      <div className="pt-5 border-t border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <FaUndo />
            Return Products
          </h3>
          <button
            type="button"
            onClick={addProductItem}
            className="flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-black transition-colors"
          >
            <FaPlus className="text-xs" />
            Add Product
          </button>
        </div>

        <div className="space-y-4">
          {productItems.map((item, index) => (
            <div
              key={index}
              className="relative bg-gray-50 border-2 border-gray-200 rounded-xl p-5"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-gray-300">
                    <span className="text-sm font-bold text-gray-700">{index + 1}</span>
                  </div>
                  <span className="text-sm font-semibold text-gray-700">Product #{index + 1}</span>
                </div>
                {productItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeProductItem(index)}
                    className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-red-100 text-red-600 transition-colors"
                  >
                    <FaTimes />
                  </button>
                )}
              </div>

              {/* Product Selection */}
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <div className="flex items-center gap-2">
                    <FaBox className="text-gray-500 text-xs" />
                    Product <span className="text-red-500">*</span>
                  </div>
                </label>
                <select
                  name="productId"
                  value={item.productId}
                  onChange={(e) => handleProductChange(index, e)}
                  required
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 text-gray-900 focus:border-black focus:ring-0 outline-none transition-all duration-300"
                >
                  <option value="">Select Product</option>
                  {products.map((prod) => (
                    <option key={prod._id} value={prod._id}>
                      {prod.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Return rate and Quantity */}
              <div className="grid grid-cols-2 gap-4">
                {/* Return rate */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    <div className="flex items-center gap-2">
                      <FaMoneyBillWave className="text-gray-500 text-xs" />
                      Return Rate <span className="text-red-500">*</span>
                    </div>
                  </label>
                  <input
                    type="number"
                    name="returnRate"
                    placeholder="e.g., 50"
                    value={item.returnRate}
                    onChange={(e) => handleProductChange(index, e)}
                    min="0"
                    required
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-black focus:ring-0 outline-none transition-all duration-300"
                  />
                </div>

                {/* Return quantity */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Return Quantity <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="returnQuantity"
                    placeholder="e.g., 10"
                    value={item.returnQuantity}
                    onChange={(e) => handleProductChange(index, e)}
                    min="0"
                    required
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-black focus:ring-0 outline-none transition-all duration-300"
                  />
                </div>
              </div>

              {/* Total items */}
              <div className="mt-3 pt-3 border-t border-gray-200">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Return Value:</span>
                  <span className="text-lg font-bold text-gray-900">
                    Rs {((item.returnRate || 0) * (item.returnQuantity || 0)).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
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
              <span>Recording Movement...</span>
            </>
          ) : (
            <>
              <span>Record Stock Movement</span>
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

export default StockMovementForm;