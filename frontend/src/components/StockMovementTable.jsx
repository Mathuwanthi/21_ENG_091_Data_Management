import React, { useEffect, useState } from "react";
import axios from "axios";
import API_BASE_URL from "../config";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { FaPlus, FaSearch, FaUndo, FaEye, FaEdit, FaTrash, FaTimes, FaExclamationTriangle } from "react-icons/fa";

const StockMovementTable = () => {
  const [stockMovements, setStockMovements] = useState([]);
  const [filteredMovements, setFilteredMovements] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMovement, setSelectedMovement] = useState(null);
  const [deleteMovementId, setDeleteMovementId] = useState(null);
  const navigate = useNavigate();

  const fetchData = async () => {
    try {
      setLoading(true);
      const [movRes, prodRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/stock-movements/get`),
        axios.get(`${API_BASE_URL}/api/products/get`),
      ]);

      if (movRes.data.success) {
        setStockMovements(movRes.data.stockMovements);
        setFilteredMovements(movRes.data.stockMovements);
      }
      if (prodRes.data.success) setProducts(prodRes.data.products);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load stock movements or products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const filtered = stockMovements.filter(movement =>
      (movement.customer?.name || "").toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredMovements(filtered);
  }, [searchTerm, stockMovements]);

  const getProductName = (productField) => {
    if (!productField) return "Unknown";
    if (typeof productField === "object") return productField.name || "Unknown";
    const found = products.find((p) => p._id === productField);
    return found ? found.name : "Unknown";
  };

  const handleView = (movement) => {
    setSelectedMovement(movement);
  };

  const handleClose = () => {
    setSelectedMovement(null);
  };

  const handleDelete = async () => {
    try {
      const res = await axios.delete(`${API_BASE_URL}/api/stock-movements/delete/${deleteMovementId}`);
      if (res.data.success) {
        toast.success("Stock movement deleted successfully");
        setDeleteMovementId(null);
        setSelectedMovement(null);
        fetchData();
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to delete stock movement");
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-12">
        <div className="flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-black mb-4"></div>
            <p className="text-gray-600">Loading stock movements...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <FaUndo className="text-gray-700" />
            Stock Return History
          </h2>
          <p className="text-sm text-gray-600 mt-1">Track all product returns from customers</p>
        </div>
        <button
          onClick={() => navigate("/admin-dashboard/stock-movements/add")}
          className="flex items-center gap-2 bg-black text-white px-6 py-3 rounded-xl font-semibold hover:bg-gray-800 transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105"
        >
          <FaPlus />
          Add Stock Return
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        {/* Search bar */}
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
                <th className="py-4 px-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Customer</th>
                <th className="py-4 px-6 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Products</th>
                <th className="py-4 px-6 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">Total Value</th>
                <th className="py-4 px-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Date</th>
                <th className="py-4 px-6 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {filteredMovements.length > 0 ? (
                filteredMovements.map((sm) => {
                  const finalTotal = (sm.products || []).reduce(
                    (sum, p) =>
                      sum + Number(p.returnRate || 0) * Number(p.returnQuantity || 0),
                    0
                  );

                  return (
                    <tr
                      key={sm._id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="py-4 px-6">
                        <div className="font-semibold text-gray-900">
                          {sm.customer?.name || "Unknown"}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <div className="font-semibold text-gray-900">{sm.products?.length || 0} items</div>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="font-bold text-gray-900">
                          Rs {finalTotal.toFixed(2)}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="text-gray-600">
                          {sm.createdAt
                            ? new Date(sm.createdAt).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })
                            : "-"}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <button
                          onClick={() => handleView(sm)}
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
                  <td colSpan="5" className="text-center py-12">
                    <div className="text-gray-400">
                      <div className="text-4xl mb-2">📦</div>
                      <p className="text-lg font-medium">No stock movements found</p>
                      <p className="text-sm">Try adjusting your search criteria</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {filteredMovements.length > 0 && (
          <div className="p-4 bg-gray-50 border-t border-gray-100">
            <p className="text-sm text-gray-600 text-center">
              Showing <span className="font-semibold text-gray-900">{filteredMovements.length}</span> of <span className="font-semibold text-gray-900">{stockMovements.length}</span> stock movements
            </p>
          </div>
        )}
      </div>

      {/* Stock Movement Details */}
      {selectedMovement && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl relative animate-fadeIn max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 sticky top-0 bg-white z-10">
              <h2 className="text-2xl font-bold text-gray-900">
                Stock Movement Details
              </h2>
              <button
                onClick={handleClose}
                className="flex items-center justify-center w-10 h-10 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <FaTimes className="text-gray-500 text-xl" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Customer</p>
                  <p className="text-base font-semibold text-gray-900">
                    {selectedMovement.customer?.name || "Unknown"}
                  </p>
                </div>

                <div className="p-4 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Date</p>
                  <p className="text-base font-semibold text-gray-900">
                    {selectedMovement.createdAt
                      ? new Date(selectedMovement.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })
                      : "-"}
                  </p>
                </div>

                <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                  <p className="text-xs text-blue-700 uppercase tracking-wider mb-3">Returned Products</p>
                  <div className="space-y-2">
                    {selectedMovement.products?.map((p, idx) => (
                      <div key={idx} className="flex justify-between items-center bg-white p-3 rounded-lg">
                        <div>
                          <p className="font-semibold text-gray-900">{getProductName(p.product)}</p>
                          <p className="text-sm text-gray-600">Quantity: {p.returnQuantity}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-gray-900">Rs {Number(p.returnRate || 0).toFixed(2)}</p>
                          <p className="text-sm text-gray-600">
                            Subtotal: Rs {(Number(p.returnRate || 0) * Number(p.returnQuantity || 0)).toFixed(2)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-4 bg-green-50 rounded-xl border border-green-100">
                  <p className="text-xs text-green-700 uppercase tracking-wider mb-1">Total Return Value</p>
                  <p className="text-2xl font-bold text-green-700">
                    Rs {(selectedMovement.products || []).reduce(
                      (sum, p) => sum + Number(p.returnRate || 0) * Number(p.returnQuantity || 0),
                      0
                    ).toFixed(2)}
                  </p>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => navigate(`/admin-dashboard/stock-movements/edit/${selectedMovement._id}`)}
                    className="flex-1 flex items-center justify-center gap-2 bg-black text-white px-4 py-3 rounded-xl hover:bg-gray-800 transition-all font-semibold"
                  >
                    <FaEdit />
                    Edit Movement
                  </button>
                  <button
                    onClick={() => setDeleteMovementId(selectedMovement._id)}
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
      {deleteMovementId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mx-auto mb-4">
              <FaExclamationTriangle className="text-red-600 text-2xl" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 text-center mb-2">Confirm Deletion</h3>
            <p className="text-gray-600 text-center mb-6">
              Are you sure you want to delete this stock movement? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteMovementId(null)}
                className="flex-1 px-4 py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 bg-red-600 text-white px-4 py-3 rounded-xl font-semibold hover:bg-red-700 transition"
              >
                Delete Movement
              </button>
            </div>
          </div>
        </div>
      )}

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
    </div>
  );
};

export default StockMovementTable;