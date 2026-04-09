import React, { useState, useEffect } from 'react';
import {
  FaTrophy, FaStar, FaExclamationTriangle, FaChartLine,
  FaSearch, FaFilter, FaDownload, FaSync, FaUser,
  FaMoneyBillWave, FaCalendar, FaShoppingCart, FaEye
} from 'react-icons/fa';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config';
import PageLayout from '../components/PageLayout';
import toast from 'react-hot-toast';

const MODEL_API_URL = 'http://localhost:5001/api';

const CustomerRankings = () => {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [payments, setPayments] = useState([]);
  const [returns, setReturns] = useState([]);
  const [rankedCustomers, setRankedCustomers] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [calculatingScores, setCalculatingScores] = useState(false);
  const [error, setError] = useState(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSegment, setSelectedSegment] = useState('');
  const [sortBy, setSortBy] = useState('rank');
  const [sortOrder, setSortOrder] = useState('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);

  // Fetch all data
  const fetchAllData = async () => {
    setLoading(true);
    try {
      // Fetch customers
      const customersRes = await axios.get(`${API_BASE_URL}/api/customers/get`);
      if (customersRes.data.success) {
        setCustomers(customersRes.data.customers);
        console.log('Customers loaded:', customersRes.data.customers.length);
      }

      // Fetch transactions
      const transactionsRes = await axios.get(`${API_BASE_URL}/api/transactions/get`);
      if (transactionsRes.data.success) {
        setTransactions(transactionsRes.data.transactions);
        console.log('Transactions loaded:', transactionsRes.data.transactions);
      }

      // Fetch payments
      const paymentsRes = await axios.get(`${API_BASE_URL}/api/payments/get`);
      if (paymentsRes.data.success) {
        setPayments(paymentsRes.data.payments);
        console.log('Payments loaded:', paymentsRes.data.payments.length);
      }

      // Fetch returns
      const returnsRes = await axios.get(`${API_BASE_URL}/api/returns/get`);
      if (returnsRes.data.success) {
        setReturns(returnsRes.data.returns);
        console.log('Returns loaded:', returnsRes.data.returns.length);
      }

      setError(null);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to fetch data. Please try again.');
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  // Calculate trustability scores for all customers
  const calculateTrustabilityScores = async () => {
    if (customers.length === 0) {
      console.log('No customers to process');
      return;
    }

    setCalculatingScores(true);

    try {
      console.log('Starting score calculation...');
      console.log('Total customers:', customers.length);
      console.log('Total transactions:', transactions.length);
      console.log('Total payments:', payments.length);
      console.log('Total returns:', returns.length);

      // Prepare batch data for all customers
      const customersData = customers.map(customer => {
        const customerTransactions = transactions.filter(t => {
          const txnCustomerId = typeof t.customerId === 'object' ? t.customerId._id : t.customerId;
          return txnCustomerId === customer._id || txnCustomerId === customer._id.toString();
        });

        // Get customer's payments
        const customerPayments = payments.filter(p => {
          if (!p.customer) return false;
          const payCustomerId = typeof p.customer === 'object' ? p.customer._id : p.customer;
          return payCustomerId === customer._id || payCustomerId === customer._id.toString();
        });

        // Get customer's returns
        const customerReturns = returns.filter(r => {
          const retCustomerId = typeof r.customerId === 'object' ? r.customerId._id : r.customerId;
          return retCustomerId === customer._id || retCustomerId === customer._id.toString();
        });

        console.log(`Customer: ${customer.name}`);
        console.log(`  Transactions: ${customerTransactions.length}`);
        console.log(`  Payments: ${customerPayments.length}`);

        // Format transactions for model
        const formattedTransactions = [];
        const joinedYear = new Date(customer.joined).getFullYear();

        // Add purchases (transactions)
        customerTransactions.forEach(txn => {
          formattedTransactions.push({
            date: new Date(txn.date).toISOString().split('T')[0],
            purchase: 1,
            payment: 0,
            return: 0,
            amount: txn.totalAmount,
            joined_year: joinedYear
          });
        });

        // Add payments
        customerPayments.forEach(pay => {
          formattedTransactions.push({
            date: new Date(pay.date).toISOString().split('T')[0],
            purchase: 0,
            payment: 1,
            return: 0,
            amount: pay.amount,
            joined_year: joinedYear
          });
        });

        // Add returns
        customerReturns.forEach(ret => {
          formattedTransactions.push({
            date: new Date(ret.date).toISOString().split('T')[0],
            purchase: 0,
            payment: 0,
            return: 1,
            amount: ret.totalRefundAmount,
            joined_year: joinedYear
          });
        });

        // Sort by date
        formattedTransactions.sort((a, b) => new Date(a.date) - new Date(b.date));

        return {
          customer_id: customer._id,
          customer_name: customer.name,
          total_due: customer.totalDue || 0,
          transactions: formattedTransactions
        };
      });

      console.log('Customers data prepared:', customersData.length);

      // Filter out customers with no transactions 
      const customersWithTransactions = customersData.filter(c => {
        const hasPurchases = c.transactions.some(t => t.purchase === 1);
        return hasPurchases;
      });

      console.log('Customers with purchases:', customersWithTransactions.length);

      if (customersWithTransactions.length === 0) {
        toast.error('No customers with purchase history found');
        setRankedCustomers([]);
        setCalculatingScores(false);
        return;
      }

      if (customersWithTransactions.length > 0) {
        console.log('Sample customer data:', JSON.stringify(customersWithTransactions[0], null, 2));
      }

      // Call ML model API 
      console.log('Sending to ML model...');
      const response = await axios.post(`${MODEL_API_URL}/predict/batch`, {
        customers: customersWithTransactions,
        analysis_date: new Date().toISOString().split('T')[0]
      });

      console.log('ML model response:', response.data);

      if (response.data.success) {
        const rankedData = response.data.data.customers;
        console.log('Ranked customers received:', rankedData.length);

        // Merge with original customer data
        const enrichedData = rankedData.map(ranked => {
          const originalCustomer = customers.find(c =>
            c._id === ranked.customer_id || c._id.toString() === ranked.customer_id
          );

          return {
            ...ranked,
            phone: originalCustomer?.phone,
            address: originalCustomer?.address,
            joined: originalCustomer?.joined,
            totalDue: originalCustomer?.totalDue || 0,
            _id: ranked.customer_id
          };
        });

        console.log('Enriched data:', enrichedData.length);

        setRankedCustomers(enrichedData);
        calculateStatistics(enrichedData);
        toast.success(`Successfully ranked ${enrichedData.length} customers`);
      } else {
        throw new Error('ML model returned unsuccessful response');
      }
    } catch (err) {
      console.error('Error calculating scores:', err);
      console.error('Error details:', err.response?.data);

      if (err.code === 'ERR_NETWORK') {
        toast.error('Cannot connect to server.');
        setError('ML model server is not running. Start it with: cd api && python app.py');
      } else {
        toast.error('Failed to calculate trustability scores.');
        setError(err.response?.data?.error || err.message || 'Unknown error occurred');
      }
    } finally {
      setCalculatingScores(false);
    }
  };

  // Calculate statistics
  const calculateStatistics = (data) => {
    if (!data || data.length === 0) return;

    const totalCustomers = data.length;
    const avgScore = data.reduce((sum, c) => sum + c.trustability_score, 0) / totalCustomers;
    const totalOutstanding = data.reduce((sum, c) => sum + (c.features?.outstanding || 0), 0);

    const segments = {};
    data.forEach(c => {
      const segment = c.segment || 'Unknown';
      segments[segment] = (segments[segment] || 0) + 1;
    });

    const highRisk = data.filter(c =>
      (c.features?.outstanding || 0) > 100000 ||
      c.segment?.includes('At Risk')
    ).length;

    setStatistics({
      total_customers: totalCustomers,
      average_score: avgScore,
      total_outstanding: totalOutstanding,
      high_outstanding_count: highRisk,
      segments: segments
    });
  };


  useEffect(() => {
    fetchAllData();
  }, []);

  // Calculate scores when data is loaded
  useEffect(() => {
    if (customers.length > 0 && transactions.length > 0 && !calculatingScores && rankedCustomers.length === 0) {
      const timer = setTimeout(() => {
        calculateTrustabilityScores();
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [customers, transactions, payments, returns]);

  // Filter and sort customers
  const getFilteredCustomers = () => {
    let filtered = [...rankedCustomers];

    if (searchTerm) {
      filtered = filtered.filter(c =>
        c.customer_name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedSegment) {
      filtered = filtered.filter(c => c.segment === selectedSegment);
    }

    // Sort
    filtered.sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case 'rank':
          comparison = a.rank - b.rank;
          break;
        case 'score':
          comparison = b.trustability_score - a.trustability_score;
          break;
        case 'outstanding':
          comparison = (b.features?.outstanding || 0) - (a.features?.outstanding || 0);
          break;
        case 'name':
          comparison = a.customer_name.localeCompare(b.customer_name);
          break;
        default:
          comparison = 0;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return filtered;
  };

  const getPaginatedCustomers = () => {
    const filtered = getFilteredCustomers();
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filtered.slice(startIndex, endIndex);
  };

  const totalPages = Math.ceil(getFilteredCustomers().length / itemsPerPage);

  const refreshData = () => {
    setCurrentPage(1);
    setRankedCustomers([]);
    fetchAllData();
  };

  const getSegmentColor = (segment) => {
    if (!segment) return { bg: 'bg-gray-100', text: 'text-gray-800', border: 'border-gray-300' };

    if (segment.includes('Premium')) return { bg: 'bg-black', text: 'text-white', border: 'border-black' };
    if (segment.includes('Gold')) return { bg: 'bg-gray-800', text: 'text-white', border: 'border-gray-800' };
    if (segment.includes('Silver')) return { bg: 'bg-gray-600', text: 'text-white', border: 'border-gray-600' };
    if (segment.includes('Bronze')) return { bg: 'bg-gray-400', text: 'text-white', border: 'border-gray-400' };
    if (segment.includes('At Risk')) return { bg: 'bg-gray-200', text: 'text-gray-900', border: 'border-gray-300' };

    return { bg: 'bg-gray-100', text: 'text-gray-800', border: 'border-gray-300' };
  };

  const formatCurrency = (amount) => {
    return `Rs. ${amount?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const exportToCSV = () => {
    const headers = ['Rank', 'Customer Name', 'Segment', 'Score', 'Frequency', 'Outstanding', 'Return Rate'];
    const csvData = rankedCustomers.map(customer => [
      customer.rank,
      customer.customer_name,
      customer.segment,
      customer.trustability_score.toFixed(2),
      customer.features?.frequency_per_month?.toFixed(2) || 0,
      customer.features?.outstanding?.toFixed(2) || 0,
      customer.features?.return_rate?.toFixed(2) || 0
    ]);

    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `customer_rankings_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    toast.success('Rankings exported to CSV');
  };

  if (loading) {
    return (
      <PageLayout title="Customer Rankings">
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-black mx-auto mb-4"></div>
            <p className="text-gray-600 font-medium">Loading customer data...</p>
            <p className="text-sm text-gray-500 mt-2">Fetching customers, transactions, and payments</p>
          </div>
        </div>
      </PageLayout>
    );
  }

  if (error && rankedCustomers.length === 0) {
    return (
      <PageLayout title="Customer Rankings">
        <div className="flex items-center justify-center p-4">
          <div className="bg-red-50 border border-red-200 rounded-xl p-8 max-w-md">
            <FaExclamationTriangle className="text-red-500 text-5xl mx-auto mb-4" />
            <h3 className="text-xl font-bold text-red-800 mb-3 text-center">Error</h3>
            <p className="text-red-700 text-sm text-center mb-6">{error}</p>
            <button
              onClick={refreshData}
              className="w-full bg-red-600 text-white py-3 px-4 rounded-lg hover:bg-red-700 transition font-medium"
            >
              Retry
            </button>
          </div>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout title="Customer Rankings" description="AI-powered customer trustability analysis">
      <div className="space-y-6">

        {/* Header */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                <FaTrophy className="text-gray-900" />
                Customer Trustability Rankings
              </h1>
              <p className="text-gray-600 mt-2">
                AI-powered analysis based on purchase behavior, payment patterns, and transaction history
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={exportToCSV}
                disabled={rankedCustomers.length === 0}
                className="flex items-center gap-2 bg-gray-900 text-white px-5 py-3 rounded-lg hover:bg-gray-800 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FaDownload />
                Export
              </button>
              <button
                onClick={refreshData}
                disabled={loading || calculatingScores}
                className="flex items-center gap-2 bg-white border-2 border-gray-900 text-gray-900 px-5 py-3 rounded-lg hover:bg-gray-50 transition font-medium disabled:opacity-50"
              >
                <FaSync className={calculatingScores || loading ? 'animate-spin' : ''} />
                Refresh
              </button>
            </div>
          </div>

          {/* Calculating Progress */}
          {calculatingScores && (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 flex items-center gap-3">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-900"></div>
              <div>
                <span className="text-gray-700 font-medium">
                  Calculating trustability scores...
                </span>
                <p className="text-xs text-gray-500 mt-1">
                  Processing {customers.length} customers with ML model
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Statistics Cards */}
        {statistics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6 hover:shadow-md transition">
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 rounded-lg bg-gray-900 flex items-center justify-center">
                  <FaUser className="text-white text-xl" />
                </div>
                <FaChartLine className="text-gray-300 text-2xl" />
              </div>
              <p className="text-sm text-gray-600 font-medium">Total Customers</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{statistics.total_customers}</p>
              <p className="text-xs text-gray-500 mt-2">Analyzed and ranked</p>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6 hover:shadow-md transition">
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 rounded-lg bg-gray-900 flex items-center justify-center">
                  <FaStar className="text-white text-xl" />
                </div>
                <FaChartLine className="text-gray-300 text-2xl" />
              </div>
              <p className="text-sm text-gray-600 font-medium">Average Score</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{statistics.average_score.toFixed(1)}</p>
              <p className="text-xs text-gray-500 mt-2">Out of 100</p>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6 hover:shadow-md transition">
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 rounded-lg bg-gray-900 flex items-center justify-center">
                  <FaMoneyBillWave className="text-white text-xl" />
                </div>
                <FaChartLine className="text-gray-300 text-2xl" />
              </div>
              <p className="text-sm text-gray-600 font-medium">Total Outstanding</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {formatCurrency(statistics.total_outstanding)}
              </p>
              <p className="text-xs text-gray-500 mt-2">Across all customers</p>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6 hover:shadow-md transition">
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 rounded-lg bg-red-600 flex items-center justify-center">
                  <FaExclamationTriangle className="text-white text-xl" />
                </div>
                <FaChartLine className="text-gray-300 text-2xl" />
              </div>
              <p className="text-sm text-gray-600 font-medium">High Risk</p>
              <p className="text-3xl font-bold text-red-600 mt-1">{statistics.high_outstanding_count}</p>
              <p className="text-xs text-gray-500 mt-2">Customers need attention</p>
            </div>
          </div>
        )}

        {/* Segment Distribution */}
        {statistics?.segments && (
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <FaChartLine />
              Segment Distribution
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {Object.entries(statistics.segments).map(([segment, count]) => {
                const style = getSegmentColor(segment);
                return (
                  <button
                    key={segment}
                    onClick={() => {
                      setSelectedSegment(selectedSegment === segment ? '' : segment);
                      setCurrentPage(1);
                    }}
                    className={`rounded-lg p-4 border-2 transition hover:shadow-md ${selectedSegment === segment ? 'ring-2 ring-gray-900 ring-offset-2' : ''
                      } ${style.bg} ${style.text} ${style.border}`}
                  >
                    <div className="font-bold text-2xl">{segment.split(' - ')[0]}</div>
                    <div className="text-sm font-semibold mt-1">{count} customers</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search customer name..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none"
              />
            </div>

            {/* Segment Filter */}
            <div className="relative">
              <FaFilter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <select
                value={selectedSegment}
                onChange={(e) => {
                  setSelectedSegment(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none appearance-none bg-white cursor-pointer"
              >
                <option value="">All Segments</option>
                <option value="A - Premium">A - Premium</option>
                <option value="B - Gold">B - Gold</option>
                <option value="C - Silver">C - Silver</option>
                <option value="D - Bronze">D - Bronze</option>
                <option value="E - At Risk">E - At Risk</option>
              </select>
            </div>

            {/* Sort By */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none cursor-pointer"
            >
              <option value="rank">Sort by Rank</option>
              <option value="score">Sort by Score</option>
              <option value="outstanding">Sort by Outstanding</option>
              <option value="name">Sort by Name</option>
            </select>

            {/* Sort Order */}
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none cursor-pointer"
            >
              <option value="asc">Ascending ↑</option>
              <option value="desc">Descending ↓</option>
            </select>
          </div>
        </div>

        {/* Rankings Table */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-900 text-white">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-bold uppercase tracking-wider">Rank</th>
                  <th className="px-6 py-4 text-left text-sm font-bold uppercase tracking-wider">Customer</th>
                  <th className="px-6 py-4 text-left text-sm font-bold uppercase tracking-wider">Segment</th>
                  <th className="px-6 py-4 text-center text-sm font-bold uppercase tracking-wider">Score</th>
                  <th className="px-6 py-4 text-center text-sm font-bold uppercase tracking-wider">Frequency</th>
                  <th className="px-6 py-4 text-right text-sm font-bold uppercase tracking-wider">Outstanding</th>
                  <th className="px-6 py-4 text-center text-sm font-bold uppercase tracking-wider">Return Rate</th>
                  <th className="px-6 py-4 text-center text-sm font-bold uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {calculatingScores && rankedCustomers.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
                        <p className="text-gray-600 font-medium">Calculating trustability scores...</p>
                        <p className="text-sm text-gray-500">This may take a moment</p>
                      </div>
                    </td>
                  </tr>
                ) : rankedCustomers.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-12 text-center text-gray-500">
                      <FaSearch className="mx-auto text-4xl text-gray-300 mb-3" />
                      <p className="text-lg font-medium">No ranked customers yet</p>
                      <p className="text-sm mt-1">
                        {customers.length === 0 ? 'No customers in database' :
                          transactions.length === 0 ? 'No transactions found' :
                            'Try refreshing the page'}
                      </p>
                    </td>
                  </tr>
                ) : getPaginatedCustomers().length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-12 text-center text-gray-500">
                      <FaSearch className="mx-auto text-4xl text-gray-300 mb-3" />
                      <p className="text-lg font-medium">No customers found</p>
                      <p className="text-sm mt-1">Try adjusting your filters</p>
                    </td>
                  </tr>
                ) : (
                  getPaginatedCustomers().map((customer) => {
                    const segmentStyle = getSegmentColor(customer.segment);
                    return (
                      <tr
                        key={customer._id}
                        className="hover:bg-gray-50 transition cursor-pointer"
                        onClick={() => navigate(`/admin-dashboard/customers/view/${customer._id}`)}
                      >
                        {/* Rank */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            {customer.rank <= 3 && (
                              <FaTrophy
                                className={`text-xl ${customer.rank === 1 ? 'text-yellow-500' :
                                  customer.rank === 2 ? 'text-gray-400' :
                                    'text-orange-600'
                                  }`}
                              />
                            )}
                            <span className="text-lg font-bold text-gray-900">
                              #{customer.rank}
                            </span>
                          </div>
                        </td>

                        {/* Customer */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gray-900 flex items-center justify-center flex-shrink-0">
                              <FaUser className="text-white" />
                            </div>
                            <div>
                              <div className="text-sm font-bold text-gray-900">
                                {customer.customer_name}
                              </div>
                              <div className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                                <FaCalendar />
                                {customer.features?.loyalty_years} years with us
                              </div>
                            </div>
                          </div>
                        </td>
                        {/* Segment */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-3 py-1.5 inline-flex text-xs font-bold rounded-lg border-2 ${segmentStyle.bg} ${segmentStyle.text} ${segmentStyle.border}`}>
                            {customer.segment.split(' - ')[0]}
                          </span>
                        </td>

                        {/* Score */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex flex-col items-center">
                            <span className="text-2xl font-bold text-gray-900">
                              {customer.trustability_score.toFixed(1)}
                            </span>
                            <div className="w-full bg-gray-200 rounded-full h-2 mt-2" style={{ width: '100px' }}>
                              <div
                                className="bg-gray-900 h-2 rounded-full transition-all"
                                style={{ width: `${customer.trustability_score}%` }}
                              ></div>
                            </div>
                          </div>
                        </td>

                        {/* Frequency */}
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <div className="flex flex-col items-center">
                            <FaShoppingCart className="text-gray-700 mb-1" />
                            <span className="text-base font-bold text-gray-900">
                              {customer.features?.frequency_per_month?.toFixed(1) || '0.0'}
                            </span>
                            <span className="text-xs text-gray-500">per month</span>
                          </div>
                        </td>

                        {/* Outstanding */}
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <span className={`text-sm font-bold ${(customer.features?.outstanding || 0) > 100000 ? 'text-red-600' :
                            (customer.features?.outstanding || 0) > 50000 ? 'text-orange-600' :
                              (customer.features?.outstanding || 0) > 0 ? 'text-gray-700' :
                                'text-green-600'
                            }`}>
                            {formatCurrency(customer.features?.outstanding || 0)}
                          </span>
                        </td>

                        {/* Return Rate */}
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <span className={`text-sm font-bold px-2 py-1 rounded ${(customer.features?.return_rate || 0) > 10 ? 'bg-red-100 text-red-700' :
                            (customer.features?.return_rate || 0) > 5 ? 'bg-orange-100 text-orange-700' :
                              'bg-green-100 text-green-700'
                            }`}>
                            {customer.features?.return_rate?.toFixed(1) || '0.0'}%
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/admin-dashboard/customers/view/${customer._id}`);
                            }}
                            className="inline-flex items-center gap-2 text-gray-900 hover:text-gray-700 font-semibold text-sm"
                          >
                            <FaEye />
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {rankedCustomers.length > 0 && (
            <div className="bg-gray-50 px-6 py-4 flex items-center justify-between border-t border-gray-200">
              <div className="text-sm text-gray-700">
                Showing <span className="font-semibold">{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
                <span className="font-semibold">
                  {Math.min(currentPage * itemsPerPage, getFilteredCustomers().length)}
                </span> of{' '}
                <span className="font-semibold">{getFilteredCustomers().length}</span> customers
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-5 py-2 border-2 border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  ← Previous
                </button>

                <div className="flex items-center gap-2 px-4">
                  <span className="text-sm font-medium text-gray-700">
                    Page {currentPage} of {totalPages}
                  </span>
                </div>

                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage >= totalPages}
                  className="px-5 py-2 border-2 border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>

        {rankedCustomers.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Top Performers */}
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <FaTrophy className="text-gray-900" />
                Top 5 Performers
              </h3>
              <div className="space-y-3">
                {rankedCustomers.slice(0, 5).map((customer, idx) => (
                  <div
                    key={customer._id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200 hover:border-gray-900 transition cursor-pointer"
                    onClick={() => navigate(`/admin-dashboard/customers/view/${customer._id}`)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-sm">
                        {idx + 1}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">{customer.customer_name}</p>
                        <p className="text-xs text-gray-500">{customer.segment}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-gray-900">{customer.trustability_score.toFixed(1)}</p>
                      <p className="text-xs text-gray-500">score</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* At Risk Customers */}
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <FaExclamationTriangle className="text-red-600" />
                At-Risk Customers
              </h3>
              <div className="space-y-3">
                {rankedCustomers
                  .filter(c => c.segment?.includes('At Risk') || (c.features?.outstanding || 0) > 100000)
                  .slice(0, 5)
                  .map((customer) => (
                    <div
                      key={customer._id}
                      className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200 hover:border-red-400 transition cursor-pointer"
                      onClick={() => navigate(`/admin-dashboard/customers/view/${customer._id}`)}
                    >
                      <div className="flex items-center gap-3">
                        <FaExclamationTriangle className="text-red-600" />
                        <div>
                          <p className="font-semibold text-gray-900 text-sm">{customer.customer_name}</p>
                          <p className="text-xs text-red-600">
                            {formatCurrency(customer.features?.outstanding || 0)} outstanding
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-red-600">{customer.trustability_score.toFixed(1)}</p>
                        <p className="text-xs text-gray-500">score</p>
                      </div>
                    </div>
                  ))}
                {rankedCustomers.filter(c => c.segment?.includes('At Risk') || (c.features?.outstanding || 0) > 100000).length === 0 && (
                  <div className="text-center py-6 text-gray-500">
                    <FaStar className="mx-auto text-3xl text-green-500 mb-2" />
                    <p className="text-sm font-medium">No at-risk customers</p>
                    <p className="text-xs mt-1">All customers are in good standing</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </PageLayout>
  );
};
export default CustomerRankings;