import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import API_BASE_URL from "../config";
import toast from "react-hot-toast";
import PageLayout from "../components/PageLayout";
import {
  FaUser, FaPhone, FaMapMarkerAlt, FaCalendar, FaMoneyBillWave,
  FaEdit, FaTrash, FaChartLine, FaStar, FaTrophy, FaExclamationTriangle
} from "react-icons/fa";

const MODEL_API_URL = "http://localhost:5001/api";

const statusColor = {
  Paid: "text-green-600",
  Partial: "text-orange-500",
  Unpaid: "text-red-600",
};

const ViewCustomer = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [customer, setCustomer] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [payments, setPayments] = useState([]);
  const [returns, setReturns] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [trustabilityData, setTrustabilityData] = useState(null);
  const [loadingScore, setLoadingScore] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    address: "",
    joined: "",
  });

  // Fetch customer data
  const fetchData = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/customers/get/${id}`);
      if (res.data.success) {
        const c = res.data.customer;
        setCustomer(c);
        setFormData({
          name: c.name,
          phone: c.phone,
          address: c.address,
          joined: c.joined.split("T")[0],
        });
      }

      // Fetch transactions 
      const txnRes = await axios.get(
        `${API_BASE_URL}/api/transactions/filter/${id}`
      );
      setTransactions(txnRes.data.transactions);

      // Fetch payments
      const payRes = await axios.get(
        `${API_BASE_URL}/api/payments/filter/${id}`
      );
      setPayments(payRes.data.payments);

      // Fetch returns 
      setReturns([]);

    } catch (err) {
      console.error(err);
      toast.error("Failed to load customer");
    }
  };

  // Fetch trustability score
  const fetchTrustabilityScore = async () => {
    if (!customer || transactions.length === 0) {
      return;
    }

    setLoadingScore(true);
    try {
      const formattedTransactions = [];

      // Add purchases (transactions)
      transactions.forEach(txn => {
        formattedTransactions.push({
          date: new Date(txn.date).toISOString().split('T')[0],
          purchase: 1,
          payment: 0,
          return: 0,
          amount: txn.totalAmount,
          joined_year: new Date(customer.joined).getFullYear()
        });
      });

      // Add payments
      payments.forEach(pay => {
        formattedTransactions.push({
          date: new Date(pay.date).toISOString().split('T')[0],
          purchase: 0,
          payment: 1,
          return: 0,
          amount: pay.amount,
          joined_year: new Date(customer.joined).getFullYear()
        });
      });

      // Add returns (if any)
      returns.forEach(ret => {
        formattedTransactions.push({
          date: new Date(ret.date).toISOString().split('T')[0],
          purchase: 0,
          payment: 0,
          return: 1,
          amount: ret.amount,
          joined_year: new Date(customer.joined).getFullYear()
        });
      });

      // Sort by date
      formattedTransactions.sort((a, b) => new Date(a.date) - new Date(b.date));

      // Make API call to model server
      const response = await axios.post(`${MODEL_API_URL}/predict/single`, {
        customer_id: id,
        customer_name: customer.name,
        transactions: formattedTransactions
      });

      if (response.data.success) {
        setTrustabilityData(response.data.data);
      }
    } catch (err) {
      console.error("Error fetching trustability score:", err);
      toast.error("Failed to calculate trustability score");
    } finally {
      setLoadingScore(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  useEffect(() => {
    if (customer && transactions.length > 0) {
      fetchTrustabilityScore();
    }
  }, [customer, transactions, payments, returns]);

  const handleEdit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.put(
        `${API_BASE_URL}/api/customers/update/${id}`,
        formData
      );
      if (res.data.success) {
        toast.success("Updated successfully");
        setIsEditing(false);
        fetchData();
      }
    } catch (err) {
      toast.error("Update failed");
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this customer?")) {
      return;
    }
    try {
      await axios.delete(`${API_BASE_URL}/api/customers/delete/${id}`);
      toast.success("Customer deleted");
      navigate("/admin-dashboard/customers");
    } catch (err) {
      toast.error("Delete failed");
    }
  };

  const getSegmentStyle = (segment) => {
    if (!segment) return { bg: "bg-gray-100", text: "text-gray-800", border: "border-gray-300" };

    if (segment.includes("Premium")) return { bg: "bg-black", text: "text-white", border: "border-black" };
    if (segment.includes("Gold")) return { bg: "bg-gray-800", text: "text-white", border: "border-gray-800" };
    if (segment.includes("Silver")) return { bg: "bg-gray-600", text: "text-white", border: "border-gray-600" };
    if (segment.includes("Bronze")) return { bg: "bg-gray-400", text: "text-white", border: "border-gray-400" };
    if (segment.includes("At Risk")) return { bg: "bg-gray-200", text: "text-gray-900", border: "border-gray-300" };

    return { bg: "bg-gray-100", text: "text-gray-800", border: "border-gray-300" };
  };

  const getScoreLabel = (score) => {
    if (score >= 80) return "Excellent";
    if (score >= 60) return "Good";
    if (score >= 40) return "Fair";
    if (score >= 20) return "Poor";
    return "Critical";
  };

  if (!customer)
    return (
      <PageLayout title="View Customer">
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black"></div>
        </div>
      </PageLayout>
    );

  const segmentStyle = trustabilityData ? getSegmentStyle(trustabilityData.segment) : null;

  return (
    <PageLayout
      title={`Customer Profile`}
      description="Complete customer overview with trustability analysis"
    >
      <div className="max-w-7xl mx-auto space-y-6">

        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-gray-900 to-gray-700 px-8 py-6">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center">
                  <FaUser className="text-gray-900 text-2xl" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-white">{customer.name}</h1>
                  <p className="text-gray-300 text-sm mt-1">Customer ID: {id.slice(-6).toUpperCase()}</p>
                </div>
              </div>

              <div className="flex gap-3">
                {!isEditing && (
                  <>
                    <button
                      onClick={() => setIsEditing(true)}
                      className="px-5 py-2.5 bg-white text-gray-900 rounded-lg hover:bg-gray-100 transition flex items-center gap-2 font-medium"
                    >
                      <FaEdit /> Edit
                    </button>
                    <button
                      onClick={handleDelete}
                      className="px-5 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition flex items-center gap-2 font-medium"
                    >
                      <FaTrash /> Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Customer Details */}
          <div className="p-8">
            {!isEditing ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <FaPhone className="text-gray-700" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Phone Number</p>
                    <p className="text-base font-semibold text-gray-900 mt-1">{customer.phone}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <FaMapMarkerAlt className="text-gray-700" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Address</p>
                    <p className="text-base font-semibold text-gray-900 mt-1">{customer.address}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <FaCalendar className="text-gray-700" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Joined Date</p>
                    <p className="text-base font-semibold text-gray-900 mt-1">
                      {new Date(customer.joined).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <FaMoneyBillWave className="text-gray-700" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Total Outstanding</p>
                    <p className={`text-base font-semibold mt-1 ${customer.totalDue > 50000 ? 'text-red-600' :
                      customer.totalDue > 0 ? 'text-orange-600' :
                        'text-green-600'
                      }`}>
                      Rs. {customer.totalDue.toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleEdit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Name</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Phone</label>
                    <input
                      type="text"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Address</label>
                    <input
                      type="text"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Joined Date</label>
                    <input
                      type="date"
                      value={formData.joined}
                      onChange={(e) => setFormData({ ...formData, joined: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="submit"
                    className="px-6 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition font-medium"
                  >
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-6 py-3 bg-gray-200 text-gray-900 rounded-lg hover:bg-gray-300 transition font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Trustability Score Section */}
        {loadingScore ? (
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-8">
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-gray-900 mr-3"></div>
              <span className="text-gray-600 font-medium">Calculating trustability score...</span>
            </div>
          </div>
        ) : trustabilityData ? (
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="bg-gray-900 px-8 py-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FaChartLine className="text-white text-2xl" />
                <h2 className="text-xl font-bold text-white">Trustability Analysis</h2>
              </div>
              <span className={`px-4 py-2 rounded-lg text-sm font-bold border-2 ${segmentStyle.bg} ${segmentStyle.text} ${segmentStyle.border}`}>
                {trustabilityData.segment.split(' - ')[0]}
              </span>
            </div>

            <div className="p-8">
              {/* Score Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {/* Main Score */}
                <div className="col-span-1 md:col-span-3 lg:col-span-1">
                  <div className="text-center p-6 bg-gray-50 rounded-xl border border-gray-200">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gray-900 mb-4">
                      <FaTrophy className="text-white text-3xl" />
                    </div>
                    <div className="text-5xl font-bold text-gray-900 mb-2">
                      {trustabilityData.trustability_score.toFixed(1)}
                    </div>
                    <div className="text-sm font-semibold text-gray-600 uppercase tracking-wide">
                      Trustability Score
                    </div>
                    <div className="text-xs text-gray-500 mt-2">
                      {getScoreLabel(trustabilityData.trustability_score)}
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3 mt-4">
                      <div
                        className="bg-gray-900 h-3 rounded-full transition-all duration-500"
                        style={{ width: `${trustabilityData.trustability_score}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

                {/* Segment Details */}
                <div className="col-span-1 md:col-span-3 lg:col-span-2">
                  <div className="p-6 bg-gray-50 rounded-xl border border-gray-200 h-full">
                    <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <FaStar className="text-gray-700" />
                      Customer Segment: {trustabilityData.segment}
                    </h3>
                    <div className="space-y-3">
                      {trustabilityData.segment.includes('Premium') && (
                        <div className="flex items-start gap-3">
                          <div className="w-2 h-2 rounded-full bg-gray-900 mt-2"></div>
                          <p className="text-sm text-gray-700">
                            <strong>Top-tier customer</strong> with excellent payment history and high purchase value. Prioritize for stock allocation and exclusive offers.
                          </p>
                        </div>
                      )}
                      {trustabilityData.segment.includes('Gold') && (
                        <div className="flex items-start gap-3">
                          <div className="w-2 h-2 rounded-full bg-gray-900 mt-2"></div>
                          <p className="text-sm text-gray-700">
                            <strong>Reliable customer</strong> with good payment behavior. Maintain strong relationship and consider growth incentives.
                          </p>
                        </div>
                      )}
                      {trustabilityData.segment.includes('Silver') && (
                        <div className="flex items-start gap-3">
                          <div className="w-2 h-2 rounded-full bg-gray-900 mt-2"></div>
                          <p className="text-sm text-gray-700">
                            <strong>Average customer</strong> with acceptable performance. Monitor payment patterns and encourage more frequent purchases.
                          </p>
                        </div>
                      )}
                      {trustabilityData.segment.includes('Bronze') && (
                        <div className="flex items-start gap-3">
                          <div className="w-2 h-2 rounded-full bg-gray-900 mt-2"></div>
                          <p className="text-sm text-gray-700">
                            <strong>Below average</strong> performance. Consider shorter credit terms and close monitoring of outstanding balances.
                          </p>
                        </div>
                      )}
                      {trustabilityData.segment.includes('At Risk') && (
                        <div className="flex items-start gap-3">
                          <FaExclamationTriangle className="text-red-600 mt-1" />
                          <p className="text-sm text-gray-700">
                            <strong className="text-red-600">High risk customer.</strong> Review credit terms immediately. Consider cash-on-delivery or advance payment requirements.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Recommendations */}
              <div className="border-t border-gray-200 pt-8 mt-8">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Recommendations</h3>
                <div className="space-y-3">
                  {trustabilityData.features.outstanding > 100000 && (
                    <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                      <FaExclamationTriangle className="text-red-600 mt-1 flex-shrink-0" />
                      <div>
                        <p className="font-semibold text-red-900 text-sm">High Outstanding Alert</p>
                        <p className="text-sm text-red-700 mt-1">Outstanding exceeds Rs. 100K. Immediate follow-up recommended.</p>
                      </div>
                    </div>
                  )}

                  {trustabilityData.features.recency_days > 90 && (
                    <div className="flex items-start gap-3 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                      <FaCalendar className="text-gray-700 mt-1 flex-shrink-0" />
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">Inactive Customer</p>
                        <p className="text-sm text-gray-700 mt-1">No purchase in {trustabilityData.features.recency_days} days. Consider re-engagement campaign.</p>
                      </div>
                    </div>
                  )}

                  {trustabilityData.features.return_rate > 10 && (
                    <div className="flex items-start gap-3 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                      <FaExclamationTriangle className="text-gray-700 mt-1 flex-shrink-0" />
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">High Return Rate</p>
                        <p className="text-sm text-gray-700 mt-1">Return rate above 10%. Investigate product quality or fit issues.</p>
                      </div>
                    </div>
                  )}

                  {trustabilityData.segment.includes('Premium') && (
                    <div className="flex items-start gap-3 p-4 bg-gray-600 text-white rounded-lg">
                      <FaTrophy className="mt-1 flex-shrink-0" />
                      <div>
                        <p className="font-semibold text-sm">VIP Customer</p>
                        <p className="text-sm text-gray-200 mt-1">Maintain premium service level. Ensure priority stock allocation and exclusive benefits.</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : transactions.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-8 text-center">
            <FaChartLine className="text-gray-300 text-5xl mx-auto mb-4" />
            <p className="text-gray-600 font-medium">No transaction history available</p>
            <p className="text-sm text-gray-500 mt-2">Trustability score will be calculated once transactions are recorded</p>
          </div>
        ) : null}

        {/* Transactions Section */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-gray-900 px-8 py-5">
            <h2 className="text-xl font-bold text-white flex items-center gap-3">
              <FaMoneyBillWave />
              Transaction History
            </h2>
          </div>

          <div className="p-8">
            {transactions.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No transactions recorded yet</p>
            ) : (
              <div className="space-y-3">
                {transactions.map((t) => (
                  <div
                    key={t._id}
                    className="p-5 border border-gray-200 rounded-lg hover:border-gray-300 transition bg-white"
                  >
                    <div className="flex justify-between items-start">
                      <div className="space-y-2">
                        <div className="flex items-center gap-4">
                          <span className="text-sm font-semibold text-gray-900">
                            {new Date(t.date).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </span>
                          <span
                            className={`
                                px-3 py-1 rounded-full text-xs font-bold
                                ${t.status === 'Paid'
                                ? 'bg-green-100 text-green-700 border border-green-200'
                                : t.status === 'Partial'
                                  ? 'bg-orange-100 text-orange-700 border border-orange-200'
                                  : 'bg-red-100 text-red-700 border border-red-200'
                              }
                            `}
                          >
                            {t.status}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-6 text-sm">
                          <div>
                            <span className="text-gray-500">Total Amount</span>
                            <p className="font-bold text-gray-900 mt-1">Rs. {t.totalAmount.toFixed(2)}</p>
                          </div>
                          <div>
                            <span className="text-gray-500">Amount Paid</span>
                            <p className="font-bold text-green-600 mt-1">Rs. {t.amountPaid.toFixed(2)}</p>
                          </div>
                          <div>
                            <span className="text-gray-500">Balance</span>
                            <p className={`font-bold mt-1 ${t.balanceAmount > 0 ? 'text-red-600' : 'text-gray-900'
                              }`}>
                              Rs. {t.balanceAmount.toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => navigate(`/admin-dashboard/transactions/view/${t._id}`)}
                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Payments Section */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-gray-900 px-8 py-5">
            <h2 className="text-xl font-bold text-white flex items-center gap-3">
              <FaMoneyBillWave />
              Payment History
            </h2>
          </div>

          <div className="p-8">
            {payments.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No payments recorded yet</p>
            ) : (
              <div className="space-y-3">
                {payments.map((p) => (
                  <div
                    key={p._id}
                    className="p-5 border border-gray-200 rounded-lg hover:border-gray-300 transition bg-white"
                  >
                    <div className="flex justify-between items-center">
                      <div className="space-y-2">
                        <div className="flex items-center gap-4">
                          <span className="text-sm font-semibold text-gray-900">
                            {new Date(p.date).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </span>
                          <span className="px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700 border border-gray-200 capitalize">
                            {p.mode}
                          </span>
                        </div>

                        <div className="text-2xl font-bold text-green-600">
                          Rs. {p.amount.toFixed(2)}
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-xs text-gray-500">Payment ID</p>
                        <p className="text-sm font-mono text-gray-700 mt-1">{p._id.slice(-8).toUpperCase()}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Summary Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wide">Total Transactions</h3>
              <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center">
                <FaChartLine className="text-gray-700" />
              </div>
            </div>
            <p className="text-3xl font-bold text-gray-900">{transactions.length}</p>
            <p className="text-xs text-gray-500 mt-2">Recorded purchases</p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wide">Total Paid</h3>
              <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center">
                <FaMoneyBillWave className="text-gray-700" />
              </div>
            </div>
            <p className="text-3xl font-bold text-green-600">
              Rs. {payments.reduce((sum, p) => sum + p.amount, 0).toFixed(2)}
            </p>
            <p className="text-xs text-gray-500 mt-2">From {payments.length} payments</p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wide">Payment Ratio</h3>
              <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center">
                <FaStar className="text-gray-700" />
              </div>
            </div>
            <p className="text-3xl font-bold text-gray-900">
              {transactions.length > 0
                ? ((payments.reduce((sum, p) => sum + p.amount, 0) /
                  transactions.reduce((sum, t) => sum + t.totalAmount, 0)) * 100).toFixed(1)
                : 0}%
            </p>
            <p className="text-xs text-gray-500 mt-2">Of total purchases</p>
          </div>
        </div>

      </div>
    </PageLayout>
  );
};
export default ViewCustomer;
