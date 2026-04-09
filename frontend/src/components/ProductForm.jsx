import React, { useState } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config.js';
import toast from 'react-hot-toast';
import { FaBox, FaTag, FaMoneyBillWave, FaWarehouse, FaUndo, FaCalendar, FaArrowLeft, FaPlus, FaTimes } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

const ProductForm = ({ onProductAdded }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    unitPrice: '',
    reorderLevel: '',
    returnQuantity: '',
  });

  const [batches, setBatches] = useState([
    { quantity: '', expiryDate: '' }
  ]);

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleBatchChange = (index, field, value) => {
    const updatedBatches = [...batches];
    updatedBatches[index][field] = value;
    setBatches(updatedBatches);
  };

  const addBatch = () => {
    setBatches([...batches, { quantity: '', expiryDate: '' }]);
  };

  const removeBatch = (index) => {
    if (batches.length === 1) return;
    setBatches(batches.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (Number(formData.unitPrice) <= 0 || Number(formData.reorderLevel) < 0 || Number(formData.returnQuantity) < 0) {
      toast.error("Please enter valid positive values.");
      setLoading(false);
      return;
    }

    for (let batch of batches) {
      if (Number(batch.quantity) <= 0) {
        toast.error("Batch quantities must be positive.");
        setLoading(false);
        return;
      }
      if (formData.category === "Perishable" && !batch.expiryDate) {
        toast.error("Expiry date required for all perishable batches.");
        setLoading(false);
        return;
      }
    }

    try {
      const payload = {
        ...formData,
        unitPrice: Number(formData.unitPrice),
        reorderLevel: Number(formData.reorderLevel),
        returnQuantity: Number(formData.returnQuantity),
        batches: batches.map((b, i) => ({
          batchId: `BATCH${i + 1}`,
          quantity: Number(b.quantity),
          expiryDate: formData.category === "Perishable" ? new Date(b.expiryDate) : null
        }))
      };

      const res = await axios.post(`${API_BASE_URL}/api/products/create`, payload);

      if (res.data.success) {
        toast.success("Product added successfully!");
        setFormData({
          name: '',
          category: '',
          unitPrice: '',
          reorderLevel: '',
          returnQuantity: ''
        });
        setBatches([{ quantity: '', expiryDate: '' }]);
        onProductAdded();
      }
    } catch (err) {
      console.error("Error adding product:", err);
      toast.error("Error adding product");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-7">
      <div className="flex items-start gap-4 pb-5 border-b border-gray-100">
        <button
          type="button"
          onClick={() => navigate("/admin-dashboard/products")}
          className="flex items-center justify-center w-11 h-11 rounded-xl bg-gray-100 hover:bg-gray-900 hover:text-white transition-all duration-300 group"
        >
          <FaArrowLeft className="text-gray-700 group-hover:text-white transition-colors" />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-1">Product Information</h2>
          <p className="text-sm text-gray-500">Add a new product to your inventory system</p>
        </div>
      </div>

      {/* Basic Information */}
      <div className="space-y-6">
        {/* Product Name */}
        <div className="group">
          <label className="block text-sm font-semibold text-gray-800 mb-2.5">
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
                <FaBox className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
              </div>
              <span>Product Name</span>
              <span className="text-red-500">*</span>
            </div>
          </label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
            placeholder="e.g., Water Bottle 500ml"
            className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
          />
        </div>

        {/* Category and Unit price */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Category */}
          <div className="group">
            <label className="block text-sm font-semibold text-gray-800 mb-2.5">
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
                  <FaTag className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
                </div>
                <span>Category</span>
                <span className="text-red-500">*</span>
              </div>
            </label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              required
              className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
            >
              <option value="">Select Category</option>
              <option value="Perishable">Perishable</option>
              <option value="Non-Perishable">Non-Perishable</option>
            </select>
          </div>

          {/* Unit Price */}
          <div className="group">
            <label className="block text-sm font-semibold text-gray-800 mb-2.5">
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
                  <FaMoneyBillWave className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
                </div>
                <span>Unit Price (Rs)</span>
                <span className="text-red-500">*</span>
              </div>
            </label>
            <input
              type="number"
              name="unitPrice"
              value={formData.unitPrice}
              onChange={handleChange}
              required
              min="1"
              placeholder="e.g., 100"
              className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
            />
          </div>
        </div>

        {/* Reorder level and Return quantity  */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Reorder level */}
          <div className="group">
            <label className="block text-sm font-semibold text-gray-800 mb-2.5">
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
                  <FaWarehouse className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
                </div>
                <span>Reorder Level</span>
                <span className="text-red-500">*</span>
              </div>
            </label>
            <input
              type="number"
              name="reorderLevel"
              value={formData.reorderLevel}
              onChange={handleChange}
              required
              min="0"
              placeholder="Minimum stock threshold"
              className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
            />
          </div>

          {/* Return quantity */}
          <div className="group">
            <label className="block text-sm font-semibold text-gray-800 mb-2.5">
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
                  <FaUndo className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
                </div>
                <span>Return Quantity</span>
                <span className="text-red-500">*</span>
              </div>
            </label>
            <input
              type="number"
              name="returnQuantity"
              value={formData.returnQuantity}
              onChange={handleChange}
              required
              min="0"
              placeholder="Initial return quantity"
              className="w-full px-5 py-3.5 rounded-xl border-2 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
            />
          </div>
        </div>
      </div>

      {/* Batches section */}
      <div className="pt-5 border-t border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">Batch Information</h3>
          {formData.category === "Perishable" && (
            <button
              type="button"
              onClick={addBatch}
              className="flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-black transition-colors"
            >
              <FaPlus className="text-xs" />
              Add Batch
            </button>
          )}
        </div>

        <div className="space-y-4">
          {batches.map((batch, index) => (
            <div key={index} className="relative bg-gray-50 border-2 border-gray-200 rounded-xl p-5">
              {/* Batch header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-gray-300">
                    <span className="text-sm font-bold text-gray-700">{index + 1}</span>
                  </div>
                  <span className="text-sm font-semibold text-gray-700">Batch #{index + 1}</span>
                </div>
                {batches.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeBatch(index)}
                    className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-red-100 text-red-600 transition-colors"
                  >
                    <FaTimes />
                  </button>
                )}
              </div>

              {/* Batch fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Quantity */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Quantity <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={batch.quantity}
                    onChange={(e) => handleBatchChange(index, "quantity", e.target.value)}
                    required
                    min="1"
                    placeholder="Units in batch"
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-black focus:ring-0 outline-none transition-all duration-300"
                  />
                </div>

                {/* Expiry date */}
                {formData.category === "Perishable" && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      <div className="flex items-center gap-2">
                        <FaCalendar className="text-gray-500 text-xs" />
                        Expiry Date <span className="text-red-500">*</span>
                      </div>
                    </label>
                    <input
                      type="date"
                      value={batch.expiryDate}
                      onChange={(e) => handleBatchChange(index, "expiryDate", e.target.value)}
                      required
                      className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 text-gray-900 focus:border-black focus:ring-0 outline-none transition-all duration-300"
                    />
                  </div>
                )}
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
              <span>Adding Product...</span>
            </>
          ) : (
            <>
              <span>Add Product</span>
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

export default ProductForm;