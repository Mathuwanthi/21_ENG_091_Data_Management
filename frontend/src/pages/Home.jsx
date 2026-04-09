import React, { useEffect, useState } from 'react'
import PageLayout from '../components/PageLayout'
import {
  FaBoxes,
  FaUsers,
  FaChartLine,
  FaMoneyBillWave,
  FaShoppingCart,
  FaClock,
  FaArrowUp,
  FaArrowDown,
  FaStar,
  FaBrain,
  FaTrophy,
  FaExclamationTriangle,
  FaCheckCircle,
  FaHourglassHalf
} from 'react-icons/fa'
import { useNavigate } from 'react-router-dom'
import API_BASE_URL from '../config'
import axios from 'axios'

const Home = () => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [dashboardData, setDashboardData] = useState({
    totalProducts: 0,
    totalStock: 0,
    totalCustomers: 0,
    totalTransactions: 0,
    totalRevenue: 0,
    totalPaid: 0,
    totalOutstanding: 0,
    lowStockProducts: 0,
    expiringProducts: 0,
    paidTransactions: 0,
    partialTransactions: 0,
    unpaidTransactions: 0,
    recentTransactions: [],
    topProducts: [],
    topCustomers: [],
    lowStockList: []
  })

  useEffect(() => {
    document.title = "Dashboard - Stock Master"
    fetchDashboardData()
  }, [])


  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')

      // Fetch all necessary data in parallel
      const [
        productsRes,
        customersRes,
        transactionsRes,
        paymentsRes
      ] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/products/get`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API_BASE_URL}/api/customers/get`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API_BASE_URL}/api/transactions/get`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API_BASE_URL}/api/payments/get`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])

      const products = productsRes.data.products || []
      const customers = customersRes.data.customers || []
      const transactions = transactionsRes.data.transactions || []
      const payments = paymentsRes.data.payments || []

      console.log('Products:', products.length)
      console.log('Customers:', customers.length)
      console.log('Transactions:', transactions.length)
      console.log('Sample Transaction:', transactions[0])

      // Calculate total stock across all batches
      const totalStock = products.reduce((sum, product) => {
        const productStock = product.batches?.reduce((batchSum, batch) =>
          batchSum + (batch.quantity || 0), 0) || 0
        return sum + productStock
      }, 0)

      // Calculate products metrics
      const lowStockProducts = products.filter(p => {
        const currentStock = p.batches?.reduce((sum, batch) =>
          sum + (batch.quantity || 0), 0) || 0
        return currentStock <= p.reorderLevel
      })

      // Check for expiring products (within 30 days)
      const today = new Date()
      const thirtyDaysFromNow = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)
      const expiringProducts = products.filter(p =>
        p.batches?.some(batch => {
          if (!batch.expiryDate) return false
          const expiryDate = new Date(batch.expiryDate)
          return expiryDate >= today && expiryDate <= thirtyDaysFromNow
        })
      ).length

      // Calculate transaction metrics
      const totalRevenue = transactions.reduce((sum, t) => sum + (t.totalAmount || 0), 0)
      const totalPaidAmount = transactions.reduce((sum, t) => sum + (t.amountPaid || 0), 0)
      const totalOutstanding = transactions.reduce((sum, t) => sum + (t.balanceAmount || 0), 0)

      const paidTransactions = transactions.filter(t => t.status === 'Paid').length
      const partialTransactions = transactions.filter(t => t.status === 'Partial').length
      const unpaidTransactions = transactions.filter(t => t.status === 'Unpaid').length

      // Get recent transactions 
      const recentTransactions = transactions
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5)

      // Calculate top products by quantity sold
      const productSales = {}
      transactions.forEach(t => {
        t.items?.forEach(item => {
          const productId = item.productId?._id?.toString() || item.productId?.toString()
          const productName = item.productId?.name

          if (productId) {
            if (!productSales[productId]) {
              const fullProduct = products.find(p => p._id.toString() === productId)

              productSales[productId] = {
                productId: productId,
                productName: productName || fullProduct?.name || 'Unknown Product',
                category: fullProduct?.category || 'N/A',
                quantity: 0,
                revenue: 0,
                transactionCount: 0
              }
            }
            productSales[productId].quantity += item.quantity || 0
            productSales[productId].revenue += (item.quantity * item.unitPrice) || 0
            productSales[productId].transactionCount += 1
          }
        })
      })

      const topProducts = Object.values(productSales)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5)

      console.log('Top Products:', topProducts)

      // Calculate top customers by total purchase
      const customerPurchases = {}
      transactions.forEach(t => {
        const customerId = t.customerId?._id?.toString() || t.customerId?.toString()
        const customerName = t.customerName || t.customerId?.name || 'Unknown Customer'

        if (customerId) {
          if (!customerPurchases[customerId]) {
            // Find full customer details 
            const fullCustomer = customers.find(c => c._id.toString() === customerId)

            customerPurchases[customerId] = {
              customerId: customerId,
              name: customerName,
              totalPurchase: 0,
              totalPaid: 0,
              totalDue: fullCustomer?.totalDue || 0,
              transactionCount: 0
            }
          }
          customerPurchases[customerId].totalPurchase += t.totalAmount || 0
          customerPurchases[customerId].totalPaid += t.amountPaid || 0
          customerPurchases[customerId].transactionCount += 1
        }
      })

      const topCustomers = Object.values(customerPurchases)
        .sort((a, b) => b.totalPurchase - a.totalPurchase)
        .slice(0, 5)

      console.log('Top Customers:', topCustomers)

      setDashboardData({
        totalProducts: products.length,
        totalStock,
        totalCustomers: customers.length,
        totalTransactions: transactions.length,
        totalRevenue,
        totalPaid: totalPaidAmount,
        totalOutstanding,
        lowStockProducts: lowStockProducts.length,
        expiringProducts,
        paidTransactions,
        partialTransactions,
        unpaidTransactions,
        recentTransactions,
        topProducts,
        topCustomers,
        lowStockList: lowStockProducts.slice(0, 5)
      })

    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const StatCard = ({ icon: Icon, label, value, subtext, trend, color = "gray", badge }) => (
    <div className="bg-white rounded-xl p-5 border border-gray-100 hover:shadow-lg transition-all duration-300 group">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 text-gray-500 text-sm mb-2">
            <Icon className="text-base" />
            <span className="font-medium">{label}</span>
          </div>
          <div className="text-2xl font-bold text-gray-900 mb-1">{value}</div>
          {subtext && (
            <div className="text-xs text-gray-500">{subtext}</div>
          )}
          {badge && (
            <div className="mt-2">
              <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${badge.color}`}>
                {badge.icon && <badge.icon className="text-xs" />}
                {badge.text}
              </span>
            </div>
          )}
        </div>
        {trend && (
          <div className={`flex items-center gap-1 text-sm font-semibold ${trend > 0 ? 'text-green-600' : 'text-red-600'
            }`}>
            {trend > 0 ? <FaArrowUp /> : <FaArrowDown />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
    </div>
  )

  const FeatureCard = ({ icon: Icon, title, description, link, gradient }) => (
    <div
      onClick={() => navigate(link)}
      className="relative bg-white rounded-xl p-6 border border-gray-100 hover:shadow-xl transition-all duration-300 cursor-pointer group overflow-hidden"
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-300`}></div>

      <div className="relative z-10">
        <div className={`inline-flex items-center justify-center w-12 h-12 rounded-lg bg-gradient-to-br ${gradient} mb-4 group-hover:scale-110 transition-transform duration-300`}>
          <Icon className="text-white text-xl" />
        </div>
        <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-gray-700 transition-colors">
          {title}
        </h3>
        <p className="text-sm text-gray-600 leading-relaxed">
          {description}
        </p>
        <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-gray-900 group-hover:gap-3 transition-all">
          Explore Feature
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>
    </div>
  )

  const getStatusBadge = (status) => {
    const badges = {
      'Paid': { color: 'bg-green-100 text-green-800', text: 'Paid' },
      'Partial': { color: 'bg-amber-100 text-amber-800', text: 'Partial' },
      'Unpaid': { color: 'bg-red-100 text-red-800', text: 'Unpaid' }
    }
    return badges[status] || badges['Unpaid']
  }

  if (loading) {
    return (
      <PageLayout title="Dashboard Summary" description="Real-time insights and system overview">
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-black mb-4"></div>
            <p className="text-gray-600">Loading dashboard...</p>
          </div>
        </div>
      </PageLayout>
    )
  }

  return (
    <PageLayout
      title="Dashboard Summary"
      description="Real-time insights and performance metrics at a glance"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={FaBoxes}
          label="Total Products"
          value={dashboardData.totalProducts.toLocaleString()}
          subtext={`${dashboardData.totalStock.toLocaleString()} units in stock`}
          badge={
            dashboardData.lowStockProducts > 0
              ? { color: 'bg-amber-100 text-amber-800', text: `${dashboardData.lowStockProducts} low stock`, icon: FaExclamationTriangle }
              : null
          }
        />
        <StatCard
          icon={FaUsers}
          label="Active Customers"
          value={dashboardData.totalCustomers.toLocaleString()}
          subtext="Wholesale distributors"
        />
        <StatCard
          icon={FaShoppingCart}
          label="Total Transactions"
          value={dashboardData.totalTransactions.toLocaleString()}
          subtext={`${dashboardData.paidTransactions} paid, ${dashboardData.unpaidTransactions} unpaid`}
        />
        <StatCard
          icon={FaMoneyBillWave}
          label="Total Revenue"
          value={`Rs ${(dashboardData.totalRevenue / 1000).toFixed(1)}K`}
          subtext={`Rs ${(dashboardData.totalOutstanding / 1000).toFixed(1)}K outstanding`}
          badge={
            dashboardData.totalOutstanding > 0
              ? { color: 'bg-red-100 text-red-800', text: `${((dashboardData.totalOutstanding / dashboardData.totalRevenue) * 100).toFixed(0)}% unpaid` }
              : { color: 'bg-green-100 text-green-800', text: 'All settled', icon: FaCheckCircle }
          }
        />
      </div>

      {/* Payment Status Overview */}
      <div className="bg-white rounded-xl p-6 border border-gray-100">
        <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
          <FaChartLine />
          Payment Status Overview
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex items-center gap-4 p-4 bg-green-50 rounded-lg border border-green-100">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-green-100">
              <FaCheckCircle className="text-green-600 text-xl" />
            </div>
            <div>
              <div className="text-2xl font-bold text-green-900">{dashboardData.paidTransactions}</div>
              <div className="text-sm text-green-700 font-medium">Fully Paid</div>
            </div>
          </div>
          <div className="flex items-center gap-4 p-4 bg-amber-50 rounded-lg border border-amber-100">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-amber-100">
              <FaHourglassHalf className="text-amber-600 text-xl" />
            </div>
            <div>
              <div className="text-2xl font-bold text-amber-900">{dashboardData.partialTransactions}</div>
              <div className="text-sm text-amber-700 font-medium">Partial Payment</div>
            </div>
          </div>
          <div className="flex items-center gap-4 p-4 bg-red-50 rounded-lg border border-red-100">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-100">
              <FaExclamationTriangle className="text-red-600 text-xl" />
            </div>
            <div>
              <div className="text-2xl font-bold text-red-900">{dashboardData.unpaidTransactions}</div>
              <div className="text-sm text-red-700 font-medium">Unpaid</div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center gap-3 mb-6">
          <div className="h-8 w-1 bg-black rounded-full"></div>
          <h2 className="text-xl font-bold text-gray-900">AI-Powered Features</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <FeatureCard
            icon={FaBrain}
            title="Sales Prediction"
            description="Leverage machine learning to forecast future sales trends by product, season, and market conditions. Make data-driven inventory decisions."
            link="/admin-dashboard/sales-prediction"
            gradient="from-purple-600 to-indigo-600"
          />
          <FeatureCard
            icon={FaTrophy}
            title="Customer Rankings"
            description="Intelligent scoring system that evaluates customer trustability based on payment patterns, purchase frequency, and transaction history."
            link="/admin-dashboard/customer-ranking"
            gradient="from-amber-600 to-orange-600"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <div className="bg-white rounded-xl p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <FaChartLine className="text-gray-700" />
              Top Selling Products
            </h3>
            <button
              onClick={() => navigate('/admin-dashboard/products')}
              className="text-sm font-semibold text-gray-700 hover:text-black transition-colors"
            >
              View All →
            </button>
          </div>

          <div className="space-y-3">
            {dashboardData.topProducts.length > 0 ? (
              dashboardData.topProducts.map((product, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-white border border-gray-200 text-sm font-bold text-gray-700">
                      {index + 1}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-900 text-sm">{product.productName}</div>
                      <div className="text-xs text-gray-500">{product.quantity} units • {product.transactionCount} transactions</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-gray-900">Rs {(product.revenue / 1000).toFixed(1)}K</div>
                    <div className="text-xs text-gray-500">{product.category}</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">No sales data available</div>
            )}
          </div>
        </div>

        {/* Top Customers */}
        <div className="bg-white rounded-xl p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <FaStar className="text-gray-700" />
              Top Customers
            </h3>
            <button
              onClick={() => navigate('/admin-dashboard/customers')}
              className="text-sm font-semibold text-gray-700 hover:text-black transition-colors"
            >
              View All →
            </button>
          </div>

          <div className="space-y-3">
            {dashboardData.topCustomers.length > 0 ? (
              dashboardData.topCustomers.map((customer, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-white border border-gray-200 text-sm font-bold text-gray-700">
                      {index + 1}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-900 text-sm">{customer.name}</div>
                      <div className="text-xs text-gray-500">{customer.transactionCount} transactions</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-gray-900">Rs {(customer.totalPurchase / 1000).toFixed(1)}K</div>
                    {customer.totalDue > 0 && (
                      <div className="text-xs text-red-600 font-semibold">
                        Rs {(customer.totalDue / 1000).toFixed(1)}K due
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">No customer data available</div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl p-6 border border-gray-100">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <FaClock className="text-gray-700" />
            Recent Transactions
          </h3>
          <button
            onClick={() => navigate('/admin-dashboard/transactions')}
            className="text-sm font-semibold text-gray-700 hover:text-black transition-colors"
          >
            View All →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Date</th>
                <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Customer</th>
                <th className="text-center py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Items</th>
                <th className="text-right py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Total</th>
                <th className="text-right py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Paid</th>
                <th className="text-center py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {dashboardData.recentTransactions.length > 0 ? (
                dashboardData.recentTransactions.map((transaction, index) => {
                  const statusBadge = getStatusBadge(transaction.status)
                  return (
                    <tr key={index} className="hover:bg-gray-50 transition-colors">
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {new Date(transaction.date).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-sm font-medium text-gray-900">
                        {transaction.customerName}
                      </td>
                      <td className="py-3 px-4 text-sm text-center text-gray-900 font-semibold">
                        {transaction.items?.length || 0}
                      </td>
                      <td className="py-3 px-4 text-sm text-right font-bold text-gray-900">
                        Rs {transaction.totalAmount?.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-sm text-right text-gray-900">
                        Rs {transaction.amountPaid?.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${statusBadge.color}`}>
                          {statusBadge.text}
                        </span>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-gray-500">
                    No recent transactions
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Alerts Section */}
      <div className="space-y-4">
        {/* Low Stock Alert */}
        {dashboardData.lowStockProducts > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0">
                <FaExclamationTriangle className="text-amber-600 text-xl" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-bold text-amber-900 mb-1">Low Stock Alert</h4>
                <p className="text-sm text-amber-800 mb-3">
                  {dashboardData.lowStockProducts} product(s) are running low on stock and need reordering.
                </p>
                {dashboardData.lowStockList.length > 0 && (
                  <div className="space-y-2 mb-3">
                    {dashboardData.lowStockList.map((product, idx) => {
                      const currentStock = product.batches?.reduce((sum, batch) =>
                        sum + (batch.quantity || 0), 0) || 0
                      return (
                        <div key={idx} className="text-xs text-amber-900 font-medium">
                          • {product.name}: {currentStock} units (Reorder level: {product.reorderLevel})
                        </div>
                      )
                    })}
                  </div>
                )}
                <button
                  onClick={() => navigate('/admin-dashboard/products')}
                  className="text-sm font-semibold text-amber-900 underline hover:no-underline"
                >
                  Review inventory →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Expiring Products Alert */}
        {dashboardData.expiringProducts > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0">
                <FaClock className="text-red-600 text-xl" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-bold text-red-900 mb-1">Expiring Products Alert</h4>
                <p className="text-sm text-red-800">
                  {dashboardData.expiringProducts} product batch(es) are expiring within the next 30 days.
                  <button
                    onClick={() => navigate('/admin-dashboard/products')}
                    className="ml-2 font-semibold underline hover:no-underline"
                  >
                    Check expiry dates →
                  </button>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Outstanding Payments Alert */}
        {dashboardData.totalOutstanding > 50000 && (
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-5">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0">
                <FaMoneyBillWave className="text-orange-600 text-xl" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-bold text-orange-900 mb-1">High Outstanding Amount</h4>
                <p className="text-sm text-orange-800">
                  Total outstanding: Rs {dashboardData.totalOutstanding.toLocaleString()} across {dashboardData.unpaidTransactions + dashboardData.partialTransactions} transactions.
                  <button
                    onClick={() => navigate('/admin-dashboard/transactions')}
                    className="ml-2 font-semibold underline hover:no-underline"
                  >
                    View pending payments →
                  </button>
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageLayout>
  )
}

export default Home