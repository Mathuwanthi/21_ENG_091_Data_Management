import React, { useEffect, useState } from "react";
import axios from "axios";
import API_BASE_URL from "../config";
import toast from "react-hot-toast";
import { FaEye, FaEdit, FaTrash, FaTimes, FaSearch, FaExclamationTriangle, FaPlus, FaBox, FaCalendar } from "react-icons/fa";

const ProductTable = () => {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [deleteProductId, setDeleteProductId] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    category: "",
    unitPrice: "",
    reorderLevel: "",
    returnQuantity: "",
    batches: [],
  });

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/api/products/get`);
      if (res.data.success) {
        setProducts(res.data.products);
        setFilteredProducts(res.data.products);
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    const filtered = products.filter(product =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.category.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredProducts(filtered);
  }, [searchTerm, products]);

  const handleView = (product) => {
    setSelectedProduct(product);
    setFormData({
      name: product.name,
      category: product.category,
      unitPrice: product.unitPrice,
      reorderLevel: product.reorderLevel,
      returnQuantity: product.returnQuantity,
      batches: product.batches,
    });
    setIsEditing(false);
  };

  const handleClose = () => {
    setSelectedProduct(null);
    setIsEditing(false);
  };

  const handleBatchChange = (index, field, value) => {
    const updated = [...formData.batches];
    updated[index][field] = value;
    setFormData({ ...formData, batches: updated });
  };

  const addBatch = () => {
    setFormData({
      ...formData,
      batches: [...formData.batches, { batchId: `BATCH${formData.batches.length + 1}`, quantity: "", expiryDate: "" }],
    });
  };

  const removeBatch = (index) => {
    if (formData.batches.length === 1) {
      toast.error("At least one batch is required");
      return;
    }
    setFormData({
      ...formData,
      batches: formData.batches.filter((_, i) => i !== index),
    });
  };

  const handleDelete = async (id) => {
    try {
      const res = await axios.delete(`${API_BASE_URL}/api/products/delete/${id}`);
      if (res.data.success) {
        toast.success("Product deleted");
        fetchProducts();
        setSelectedProduct(null);
        setDeleteProductId(null);
      }
    } catch (err) {
      toast.error("Failed to delete");
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();

    if (formData.category === "Perishable") {
      for (let b of formData.batches) {
        if (!b.expiryDate) return toast.error("All batches must have expiry dates");
      }
    }

    try {
      const res = await axios.put(
        `${API_BASE_URL}/api/products/update/${selectedProduct._id}`,
        formData
      );

      if (res.data.success) {
        toast.success("Product updated");
        fetchProducts();
        setSelectedProduct(res.data.product);
        setIsEditing(false);
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to update product");
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-12">
        <div className="flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-black mb-4"></div>
            <p className="text-gray-600">Loading products...</p>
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
            placeholder="Search by product name or category..."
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
              <th className="py-4 px-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Product Name</th>
              <th className="py-4 px-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Category</th>
              <th className="py-4 px-6 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">Unit Price</th>
              <th className="py-4 px-6 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Total Stock</th>
              <th className="py-4 px-6 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Batches</th>
              <th className="py-4 px-6 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Reorder Level</th>
              <th className="py-4 px-6 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredProducts.length > 0 ? (
              filteredProducts.map((p) => {
                const totalStock = p.batches.reduce((sum, b) => sum + b.quantity, 0);
                const isLowStock = totalStock <= p.reorderLevel;

                return (
                  <tr key={p._id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-semibold text-gray-900">{p.name}</div>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${p.category === 'Perishable'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-blue-100 text-blue-800'
                        }`}>
                        {p.category}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="font-bold text-gray-900">Rs {Number(p.unitPrice).toLocaleString()}</div>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className={`font-bold ${isLowStock ? 'text-red-600' : 'text-green-600'}`}>
                        {totalStock}
                      </div>
                      {isLowStock && (
                        <div className="text-xs text-red-600 mt-1">Low Stock</div>
                      )}
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="font-semibold text-gray-700">{p.batches.length}</div>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="text-gray-700">{p.reorderLevel}</div>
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
                );
              })
            ) : (
              <tr>
                <td colSpan="7" className="text-center py-12">
                  <div className="text-gray-400">
                    <div className="text-4xl mb-2">📦</div>
                    <p className="text-lg font-medium">No products found</p>
                    <p className="text-sm">Try adjusting your search criteria</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {filteredProducts.length > 0 && (
        <div className="p-4 bg-gray-50 border-t border-gray-100">
          <p className="text-sm text-gray-600 text-center">
            Showing <span className="font-semibold text-gray-900">{filteredProducts.length}</span> of <span className="font-semibold text-gray-900">{products.length}</span> products
          </p>
        </div>
      )}

      {/* View / Edit model */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center p-4 z-50">
          <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white flex items-center justify-between p-6 border-b border-gray-100 z-10">
              <h2 className="text-2xl font-bold text-gray-900">
                {isEditing ? 'Edit Product' : 'Product Details'}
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
              {!isEditing ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Product Name</p>
                      <p className="text-base font-semibold text-gray-900">{formData.name}</p>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Category</p>
                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${formData.category === 'Perishable'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-blue-100 text-blue-800'
                        }`}>
                        {formData.category}
                      </span>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Unit Price</p>
                      <p className="text-lg font-bold text-gray-900">Rs {Number(formData.unitPrice).toLocaleString()}</p>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Total Stock</p>
                      <p className="text-lg font-bold text-green-600">
                        {formData.batches.reduce((sum, b) => sum + b.quantity, 0)} units
                      </p>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Reorder Level</p>
                      <p className="text-base font-semibold text-gray-900">{formData.reorderLevel}</p>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Return Quantity</p>
                      <p className="text-base font-semibold text-gray-900">{formData.returnQuantity}</p>
                    </div>
                  </div>

                  {/* Batches Section */}
                  <div className="pt-4 border-t border-gray-100">
                    <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <FaBox />
                      Batch Information
                    </h3>
                    <div className="space-y-3">
                      {formData.batches.map((batch) => (
                        <div key={batch.batchId} className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-bold text-gray-900">{batch.batchId}</p>
                              <p className="text-xs text-gray-600 mt-1">Quantity: <span className="font-semibold">{batch.quantity} units</span></p>
                            </div>
                            {batch.expiryDate && (
                              <div className="text-right">
                                <p className="text-xs text-gray-500 flex items-center gap-1 justify-end">
                                  <FaCalendar />
                                  Expiry
                                </p>
                                <p className="text-sm font-semibold text-gray-900">
                                  {new Date(batch.expiryDate).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric'
                                  })}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex-1 flex items-center justify-center gap-2 bg-black text-white px-4 py-3 rounded-xl hover:bg-gray-800 transition-all font-semibold"
                    >
                      <FaEdit />
                      Edit Product
                    </button>
                    <button
                      onClick={() => setDeleteProductId(selectedProduct._id)}
                      className="flex-1 flex items-center justify-center gap-2 bg-red-600 text-white px-4 py-3 rounded-xl hover:bg-red-700 transition-all font-semibold"
                    >
                      <FaTrash />
                      Delete
                    </button>
                  </div>
                </div>
              ) : (
                /* Edit form */
                <form onSubmit={handleEdit} className="space-y-6">
                  {/* Basic Information */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Product Name</label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Category</label>
                      <select
                        value={formData.category}
                        onChange={(e) => {
                          const newCat = e.target.value;
                          let updatedBatches = formData.batches;

                          if (newCat === "Non-Perishable") {
                            updatedBatches = updatedBatches.map((b) => ({ ...b, expiryDate: null }));
                          }

                          setFormData({ ...formData, category: newCat, batches: updatedBatches });
                        }}
                        className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition"
                      >
                        <option value="Perishable">Perishable</option>
                        <option value="Non-Perishable">Non-Perishable</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Unit Price</label>
                        <input
                          type="number"
                          value={formData.unitPrice}
                          onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Reorder Level</label>
                        <input
                          type="number"
                          value={formData.reorderLevel}
                          onChange={(e) => setFormData({ ...formData, reorderLevel: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Return Quantity</label>
                      <input
                        type="number"
                        value={formData.returnQuantity}
                        onChange={(e) => setFormData({ ...formData, returnQuantity: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition"
                        required
                      />
                    </div>
                  </div>

                  {/* Batches section */}
                  <div className="pt-4 border-t border-gray-100">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-bold text-gray-900">Batches</h3>
                      <button
                        type="button"
                        onClick={addBatch}
                        className="flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-black transition-colors"
                      >
                        <FaPlus className="text-xs" />
                        Add Batch
                      </button>
                    </div>

                    <div className="space-y-4">
                      {formData.batches.map((batch, index) => (
                        <div key={index} className="relative bg-gray-50 border-2 border-gray-200 rounded-xl p-4">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-sm font-semibold text-gray-700">Batch #{index + 1}</span>
                            {formData.batches.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeBatch(index)}
                                className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-red-100 text-red-600 transition-colors"
                              >
                                <FaTimes />
                              </button>
                            )}
                          </div>

                          <div className="space-y-3">
                            <div>
                              <label className="block text-xs font-semibold text-gray-600 mb-1">Batch ID</label>
                              <input
                                type="text"
                                value={batch.batchId}
                                onChange={(e) => handleBatchChange(index, "batchId", e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition text-sm"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-gray-600 mb-1">Quantity</label>
                              <input
                                type="number"
                                value={batch.quantity}
                                onChange={(e) => handleBatchChange(index, "quantity", e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition text-sm"
                              />
                            </div>

                            {formData.category === "Perishable" && (
                              <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1">Expiry Date</label>
                                <input
                                  type="date"
                                  value={
                                    batch.expiryDate
                                      ? batch.expiryDate.toString().split("T")[0]
                                      : ""
                                  }
                                  onChange={(e) => handleBatchChange(index, "expiryDate", e.target.value)}
                                  className="w-full px-3 py-2 rounded-lg border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition text-sm"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Form actions */}
                  <div className="flex gap-3 pt-4 border-t border-gray-100">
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

      {/* Delete Confirmation */}
      {deleteProductId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mx-auto mb-4">
              <FaExclamationTriangle className="text-red-600 text-2xl" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 text-center mb-2">Confirm Deletion</h3>
            <p className="text-gray-600 text-center mb-6">
              Are you sure you want to delete this product? This action cannot be undone and will remove all associated batch information.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteProductId(null)}
                className="flex-1 px-4 py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  await handleDelete(deleteProductId);
                }}
                className="flex-1 bg-red-600 text-white px-4 py-3 rounded-xl font-semibold hover:bg-red-700 transition"
              >
                Delete Product
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductTable;