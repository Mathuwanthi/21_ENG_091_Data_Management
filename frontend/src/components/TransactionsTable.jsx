import React, { useEffect, useState } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config';
import toast from 'react-hot-toast';
import { FaEye, FaEdit, FaTrash, FaTimes, FaSearch, FaExclamationTriangle, FaPlus, FaCalendar, FaUser, FaBox } from 'react-icons/fa';

const TransactionsTable = () => {
  const [transactions, setTransactions] = useState([]);
  const [filteredTransactions, setFilteredTransactions] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [deleteTxnId, setDeleteTxnId] = useState(null);
  const [formData, setFormData] = useState({
    customerName: "",
    date: "",
    dueDate: "",
    status: "Unpaid",
    items: [],
    totalAmount: 0,
    paidAmount: 0,
    balanceAmount: 0,
  });

  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [stockErrors, setStockErrors] = useState([]);

  // Fetch transactions, customers, products
  useEffect(() => {
    fetchTransactions();
    fetchCustomers();
    fetchProducts();
  }, []);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/api/transactions/get`);
      if (res.data.success) {
        setTransactions(res.data.transactions);
        setFilteredTransactions(res.data.transactions);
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

  const fetchProducts = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/products/get`);
      if (res.data.success) setProducts(res.data.products);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const filtered = transactions.filter(transaction =>
      transaction.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transaction.status.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredTransactions(filtered);
  }, [searchTerm, transactions]);

  // Handle popup view
  const handleView = (txn) => {
    setSelectedTxn(txn);
    setIsEditing(false);
    const total = txn.totalAmount;
    const paid = txn.amountPaid || 0;
    const balance = total - paid;
    setFormData({
      customerName: txn.customerName,
      date: txn.date ? txn.date.split("T")[0] : "",
      dueDate: txn.dueDate ? txn.dueDate.split("T")[0] : "",
      status: txn.status,
      items: txn.items.map(i => ({
        productId: i.productId._id || i.productId,
        qty: i.quantity,
        unitPrice: i.unitPrice,
      })),
      totalAmount: txn.totalAmount,
      paidAmount: paid,
      balanceAmount: balance,
    });
  };

  const handleClose = () => {
    setSelectedTxn(null);
    setIsEditing(false);
  };

  const handleDelete = (id) => {
    setDeleteTxnId(id);
  };

  // Update transaction
  const handleEdit = async (e) => {
    e.preventDefault();
    try {
      const total = formData.items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);

      const selectedCustomer = customers.find(c => c.name === formData.customerName);

      if (!selectedCustomer) {
        toast.error("Please select a valid customer");
        return;
      }

      const payload = {
        customerId: selectedCustomer._id,
        items: formData.items.map(i => ({
          productId: i.productId,
          quantity: i.qty,
          unitPrice: i.unitPrice
        })),
        dueDate: formData.dueDate,
        status: formData.status,
        amountPaid: formData.paidAmount,
      };

      await axios.put(`${API_BASE_URL}/api/transactions/update/${selectedTxn._id}`, payload);
      toast.success("Transaction updated successfully");

      const updatedItems = formData.items.map(i => ({
        productId: products.find(p => p._id === i.productId) || { _id: i.productId, name: i.productId },
        quantity: i.qty,
        unitPrice: i.unitPrice
      }));

      setSelectedTxn({
        ...selectedTxn,
        customerName: formData.customerName,
        items: updatedItems,
        totalAmount: total,
        amountPaid: formData.paidAmount,
        balanceAmount: formData.balanceAmount,
        status: formData.status,
        dueDate: formData.dueDate
      });

      fetchTransactions();
      setIsEditing(false);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Error updating transaction");
    }
  };

  const updateAmounts = (updatedItems, status) => {
    const total = updatedItems.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);
    let paid = formData.paidAmount;
    let balance = total - paid;

    if (status === "Paid") {
      paid = total;
      balance = 0;
    } else if (status === "Unpaid") {
      paid = 0;
      balance = total;
    }

    return { totalAmount: total, paidAmount: paid, balanceAmount: balance };
  };

  const handleItemChange = (index, field, value) => {
    const updatedItems = [...formData.items];
    updatedItems[index][field] = field === "qty" ? Number(value) : value;

    if (field === "productId") {
      const selectedProduct = products.find((p) => p._id === value);
      if (selectedProduct) updatedItems[index].unitPrice = selectedProduct.unitPrice || 0;
    }

    const { totalAmount, paidAmount, balanceAmount } = updateAmounts(updatedItems, formData.status);

    setFormData({
      ...formData,
      items: updatedItems,
      totalAmount,
      paidAmount,
      balanceAmount
    });
  };

  const handleAddItem = () => {
    const updatedItems = [...formData.items, { productId: "", qty: 1, unitPrice: 0 }];
    const { totalAmount, paidAmount, balanceAmount } = updateAmounts(updatedItems, formData.status);

    setFormData({
      ...formData,
      items: updatedItems,
      totalAmount,
      paidAmount,
      balanceAmount
    });
  };

  const handleRemoveItem = (index) => {
    const updatedItems = [...formData.items];
    updatedItems.splice(index, 1);
    const { totalAmount, paidAmount, balanceAmount } = updateAmounts(updatedItems, formData.status);

    setFormData({
      ...formData,
      items: updatedItems,
      totalAmount,
      paidAmount,
      balanceAmount
    });
  };

  const getStatusBadge = (status) => {
    const badges = {
      'Paid': { color: 'bg-green-100 text-green-800', text: 'Paid' },
      'Partial': { color: 'bg-amber-100 text-amber-800', text: 'Partial' },
      'Unpaid': { color: 'bg-red-100 text-red-800', text: 'Unpaid' }
    };
    return badges[status] || badges['Unpaid'];
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-12">
        <div className="flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-black mb-4"></div>
            <p className="text-gray-600">Loading transactions...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
      {/* Search Bar */}
      <div className="p-6 border-b border-gray-100">
        <div className="relative">
          <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by customer name or status..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-300 text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-black focus:border-transparent outline-none transition"
          />
        </div>
      </div>

      {/* Transactions Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="py-4 px-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Customer</th>
              <th className="py-4 px-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Product</th>
              <th className="py-4 px-6 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Qty</th>
              <th className="py-4 px-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Due Date</th>
              <th className="py-4 px-6 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">Total</th>
              <th className="py-4 px-6 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">Paid</th>
              <th className="py-4 px-6 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">Balance</th>
              <th className="py-4 px-6 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Status</th>
              <th className="py-4 px-6 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredTransactions.length > 0 ? (
              filteredTransactions.map((t, i) =>
                t.items.map((item, idx) => {
                  const statusBadge = getStatusBadge(t.status);
                  return (
                    <tr key={`${t._id}-${idx}`} className="hover:bg-gray-50 transition-colors">
                      {idx === 0 && (
                        <td rowSpan={t.items.length} className="py-4 px-6">
                          <div className="font-semibold text-gray-900">{t.customerName}</div>
                        </td>
                      )}
                      <td className="py-4 px-6">
                        <div className="text-gray-700">{item.productId?.name || item.productId}</div>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <div className="font-semibold text-gray-900">{item.quantity}</div>
                      </td>
                      {idx === 0 && (
                        <td rowSpan={t.items.length} className="py-4 px-6">
                          <div className="text-gray-600">
                            {t.dueDate ? new Date(t.dueDate).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            }) : "-"}
                          </div>
                        </td>
                      )}
                      {idx === 0 && (
                        <td rowSpan={t.items.length} className="py-4 px-6 text-right">
                          <div className="font-bold text-gray-900">Rs {Number(t.totalAmount).toLocaleString()}</div>
                        </td>
                      )}
                      {idx === 0 && (
                        <td rowSpan={t.items.length} className="py-4 px-6 text-right">
                          <div className="font-bold text-green-600">Rs {Number(t.amountPaid).toLocaleString()}</div>
                        </td>
                      )}
                      {idx === 0 && (
                        <td rowSpan={t.items.length} className="py-4 px-6 text-right">
                          <div className={`font-bold ${t.balanceAmount > 0 ? 'text-red-600' : 'text-gray-600'}`}>
                            Rs {Number(t.balanceAmount).toLocaleString()}
                          </div>
                        </td>
                      )}
                      {idx === 0 && (
                        <td rowSpan={t.items.length} className="py-4 px-6 text-center">
                          <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${statusBadge.color}`}>
                            {statusBadge.text}
                          </span>
                        </td>
                      )}
                      {idx === 0 && (
                        <td rowSpan={t.items.length} className="py-4 px-6 text-center">
                          <button
                            onClick={() => handleView(t)}
                            className="inline-flex items-center gap-2 bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-all duration-300 font-medium text-sm shadow-md hover:shadow-lg"
                          >
                            <FaEye />
                            View
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )
            ) : (
              <tr>
                <td colSpan="9" className="text-center py-12">
                  <div className="text-gray-400">
                    <div className="text-4xl mb-2">📋</div>
                    <p className="text-lg font-medium">No transactions found</p>
                    <p className="text-sm">Try adjusting your search criteria</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {filteredTransactions.length > 0 && (
        <div className="p-4 bg-gray-50 border-t border-gray-100">
          <p className="text-sm text-gray-600 text-center">
            Showing <span className="font-semibold text-gray-900">{filteredTransactions.length}</span> of <span className="font-semibold text-gray-900">{transactions.length}</span> transactions
          </p>
        </div>
      )}

      {/* Popup for View/Edit */}
      {selectedTxn && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white flex items-center justify-between p-6 border-b border-gray-100 z-10">
              <h2 className="text-2xl font-bold text-gray-900">
                {isEditing ? 'Edit Transaction' : 'Transaction Details'}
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
                  {/* Basic Info Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Customer Name</p>
                      <p className="text-base font-semibold text-gray-900">{selectedTxn.customerName}</p>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Transaction Date</p>
                      <p className="text-base font-semibold text-gray-900">
                        {new Date(selectedTxn.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </p>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Due Date</p>
                      <p className="text-base font-semibold text-gray-900">
                        {selectedTxn.dueDate ? new Date(selectedTxn.dueDate).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        }) : "-"}
                      </p>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Status</p>
                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadge(selectedTxn.status).color}`}>
                        {getStatusBadge(selectedTxn.status).text}
                      </span>
                    </div>
                  </div>

                  {/* Amount Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Total Amount</p>
                      <p className="text-xl font-bold text-gray-900">Rs {Number(selectedTxn.totalAmount).toLocaleString()}</p>
                    </div>

                    <div className="p-4 bg-green-50 rounded-xl border border-green-200">
                      <p className="text-xs text-green-700 uppercase tracking-wider mb-1">Amount Paid</p>
                      <p className="text-xl font-bold text-green-700">Rs {Number(selectedTxn.amountPaid || 0).toLocaleString()}</p>
                    </div>

                    <div className={`p-4 rounded-xl border ${(selectedTxn.balanceAmount ?? (selectedTxn.totalAmount - (selectedTxn.amountPaid || 0))) > 0
                      ? 'bg-red-50 border-red-200'
                      : 'bg-blue-50 border-blue-200'
                      }`}>
                      <p className={`text-xs uppercase tracking-wider mb-1 ${(selectedTxn.balanceAmount ?? (selectedTxn.totalAmount - (selectedTxn.amountPaid || 0))) > 0
                        ? 'text-red-700'
                        : 'text-blue-700'
                        }`}>Balance Due</p>
                      <p className={`text-xl font-bold ${(selectedTxn.balanceAmount ?? (selectedTxn.totalAmount - (selectedTxn.amountPaid || 0))) > 0
                        ? 'text-red-700'
                        : 'text-blue-700'
                        }`}>
                        Rs {Number(selectedTxn.balanceAmount ?? (selectedTxn.totalAmount - (selectedTxn.amountPaid || 0))).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {/* Items Section */}
                  <div className="pt-4 border-t border-gray-100">
                    <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <FaBox />
                      Order Items
                    </h3>
                    <div className="space-y-3">
                      {selectedTxn.items.map((item, idx) => (
                        <div key={idx} className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-bold text-gray-900">{item.productId?.name || item.productId}</p>
                              <p className="text-xs text-gray-600 mt-1">
                                Quantity: <span className="font-semibold">{item.quantity}</span> × Rs {item.unitPrice}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-bold text-gray-900">
                                Rs {(item.quantity * item.unitPrice).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex-1 flex items-center justify-center gap-2 bg-black text-white px-4 py-3 rounded-xl hover:bg-gray-800 transition-all font-semibold"
                    >
                      <FaEdit />
                      Edit Transaction
                    </button>
                    <button
                      onClick={() => handleDelete(selectedTxn._id)}
                      className="flex-1 flex items-center justify-center gap-2 bg-red-600 text-white px-4 py-3 rounded-xl hover:bg-red-700 transition-all font-semibold"
                    >
                      <FaTrash />
                      Delete
                    </button>
                  </div>
                </div>
              ) : (
                /* Edit Form */
                <form onSubmit={handleEdit} className="space-y-6">
                  {/* Customer Name */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Customer Name</label>
                    <select
                      name="customerName"
                      value={formData.customerName}
                      onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                      required
                      className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition"
                    >
                      <option value="">Select Customer</option>
                      {customers.map((cust) => (
                        <option key={cust._id} value={cust.name}>{cust.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Items Section */}
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <label className="text-lg font-bold text-gray-900">Items</label>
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
                      {formData.items.map((item, index) => (
                        <div key={index} className="relative bg-gray-50 border-2 border-gray-200 rounded-xl p-4">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-sm font-semibold text-gray-700">Item #{index + 1}</span>
                            {formData.items.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveItem(index)}
                                className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-red-100 text-red-600 transition-colors"
                              >
                                <FaTimes />
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            {/* Product */}
                            <div className="sm:col-span-2">
                              <label className="block text-xs font-semibold text-gray-600 mb-1">Product</label>
                              <select
                                value={item.productId}
                                onChange={(e) => handleItemChange(index, "productId", e.target.value)}
                                required
                                className="w-full px-3 py-2 rounded-lg border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition text-sm"
                              >
                                <option value="">Select Product</option>
                                {products.map((p) => (
                                  <option key={p._id} value={p._id}>{p.name}</option>
                                ))}
                              </select>
                            </div>

                            {/* Quantity */}
                            <div>
                              <label className="block text-xs font-semibold text-gray-600 mb-1">Qty</label>
                              <input
                                type="number"
                                value={item.qty}
                                min="1"
                                onChange={(e) => handleItemChange(index, "qty", e.target.value)}
                                className={`w-full px-3 py-2 rounded-lg border-2 focus:ring-0 outline-none transition text-sm ${stockErrors[index] ? "border-red-300 focus:border-red-500" : "border-gray-200 focus:border-black"
                                  }`}
                              />
                              {stockErrors[index] && (
                                <span className="text-red-500 text-xs mt-1">{stockErrors[index]}</span>
                              )}
                            </div>
                          </div>

                          {/* Unit Price */}
                          <div className="mt-3">
                            <label className="block text-xs font-semibold text-gray-600 mb-1">Unit Price</label>
                            <input
                              type="number"
                              value={item.unitPrice}
                              readOnly
                              className="w-full px-3 py-2 rounded-lg border-2 border-gray-200 bg-gray-100 cursor-not-allowed text-sm"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Dates and Status */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Date</label>
                      <input
                        type="date"
                        value={formData.date}
                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Due Date</label>
                      <input
                        type="date"
                        value={formData.dueDate}
                        onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition"
                      />
                    </div>
                  </div>

                  {/* Status */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => {
                        const status = e.target.value;
                        let paid = formData.paidAmount;
                        let balance = formData.balanceAmount;

                        if (status === "Paid") {
                          paid = formData.totalAmount;
                          balance = 0;
                        } else if (status === "Unpaid") {
                          paid = 0;
                          balance = formData.totalAmount;
                        } else {
                          balance = formData.totalAmount - paid;
                        }

                        setFormData({
                          ...formData,
                          status,
                          paidAmount: paid,
                          balanceAmount: balance
                        });
                      }}
                      className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition"
                    >
                      <option value="Paid">Paid</option>
                      <option value="Partial">Partial</option>
                      <option value="Unpaid">Unpaid</option>
                    </select>
                  </div>
                  {/* Paid Amount */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Paid Amount</label>
                    <input
                      type="number"
                      value={formData.paidAmount}
                      onChange={(e) => {
                        const paid = Number(e.target.value);
                        setFormData({
                          ...formData,
                          paidAmount: paid,
                          balanceAmount: formData.totalAmount - paid,
                        });
                      }}
                      className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-black focus:ring-0 outline-none transition"
                      readOnly={formData.status === "Paid" || formData.status === "Unpaid"}
                    />
                  </div>

                  {/* Balance Display */}
                  <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-semibold text-gray-700">Balance Due:</span>
                      <span className="text-lg font-bold text-gray-900">
                        Rs {formData.balanceAmount.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Form Actions */}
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
      {deleteTxnId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mx-auto mb-4">
              <FaExclamationTriangle className="text-red-600 text-2xl" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 text-center mb-2">Confirm Deletion</h3>
            <p className="text-gray-600 text-center mb-6">
              Are you sure you want to delete this transaction? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteTxnId(null)}
                className="flex-1 px-4 py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  try {
                    await axios.delete(`${API_BASE_URL}/api/transactions/delete/${deleteTxnId}`);
                    toast.success("Transaction deleted!");
                    fetchTransactions();
                    setDeleteTxnId(null);
                    if (selectedTxn && selectedTxn._id === deleteTxnId) setSelectedTxn(null);
                  } catch (err) {
                    toast.error("Failed to delete transaction");
                  }
                }}
                className="flex-1 bg-red-600 text-white px-4 py-3 rounded-xl font-semibold hover:bg-red-700 transition"
              >
                Delete Transaction
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default TransactionsTable;