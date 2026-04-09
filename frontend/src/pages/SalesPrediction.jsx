import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import {
  TrendingUp, Package, Calendar, DollarSign, AlertCircle,
  Activity, Zap, BarChart3, TrendingDown, Info
} from 'lucide-react';
import PageLayout from '../components/PageLayout';
import STOCK_API_BASE_URL from '../config';

const API_BASE_URL = 'http://localhost:8000';

const SalesPrediction = () => {
  const [products, setProducts] = useState([]);

  // Form inputs
  const [selectedProduct, setSelectedProduct] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(2025);
  const [unitPrice, setUnitPrice] = useState('');
  const [isHoliday, setIsHoliday] = useState(false);
  const [isPromotion, setIsPromotion] = useState(false);

  // Prediction type
  const [predictionType, setPredictionType] = useState('monthly');

  // State
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [modelInfo, setModelInfo] = useState(null);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const years = [2025, 2026, 2027, 2028, 2029, 2030];

  useEffect(() => {
    loadProducts();
    loadModelInfo();
  }, []);

  useEffect(() => {
    if (selectedProduct && products.length > 0) {
      const product = products.find(p => p.product_id === selectedProduct);
      if (product) {
        setUnitPrice(product.avg_unit_price.toFixed(2));
      }
    }
  }, [selectedProduct, products]);

  const loadProducts = async () => {
    try {
      // Fetch products from Stock Master backend
      const response = await axios.get(`${STOCK_API_BASE_URL}/api/products/get`);
      if (response.data.success) {
        const mappedProducts = response.data.products.map(p => ({
          product_id: p._id,
          product_name: p.name,
          product_category: p.category || 'General',
          avg_unit_price: p.unitPrice || 0,
          avg_monthly_quantity: 0
        }));
        setProducts(mappedProducts);
        if (mappedProducts.length > 0) {
          setSelectedProduct(mappedProducts[0].product_id);
        }
      }
    } catch (error) {
      console.error('Error loading products:', error);
      setError('Failed to load products. Make sure the Stock Master backend is running.');
    }
  };

  const loadModelInfo = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/`);
      setModelInfo(response.data);
    } catch (error) {
      console.error('Error loading model info:', error);
    }
  };

  const validateInputs = () => {
    if (!selectedProduct) {
      setError('Please select a product');
      return false;
    }

    if (!unitPrice || parseFloat(unitPrice) <= 0) {
      setError('Please enter a valid unit price');
      return false;
    }

    setError(null);
    return true;
  };

  const handlePredict = async () => {
    if (!validateInputs()) {
      return;
    }

    setLoading(true);
    setResult(null);
    setError(null);

    try {
      let endpoint = '';
      let payload = {
        product_id: selectedProduct,
        unit_price: parseFloat(unitPrice),
        holiday: isHoliday ? 1 : 0,
        promotion: isPromotion ? 1 : 0,
        year: selectedYear
      };

      if (predictionType === 'monthly') {
        endpoint = '/predict';
        payload.month = selectedMonth;
      } else if (predictionType === 'yearly') {
        endpoint = '/predict_yearly';
      } else {
        endpoint = '/predict_comparison';
        payload.month = selectedMonth;
      }

      const response = await axios.post(`${API_BASE_URL}${endpoint}`, payload);

      if (response.data.success) {
        setResult(response.data);
      } else {
        setError(response.data.error || 'Prediction failed');
      }
    } catch (err) {
      console.error('Prediction error:', err);
      setError(err.response?.data?.error || 'An error occurred during prediction');
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toLocaleString();
  };

  const getSelectedProduct = () => {
    return products.find(p => p.product_id === selectedProduct);
  };

  return (
    <PageLayout title={"Sales Forecasting"} description={"AI-powered monthly sales predictions with temporal trends"}>
      <div className="min-h-screen bg-white p-6">
        <div className="max-w-7xl mx-auto">

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Inputs */}
            <div className="lg:col-span-1">
              <div className="bg-white border-2 border-gray-900 rounded-lg overflow-hidden sticky top-6">
                <div className="bg-gray-900 px-6 py-4 border-b border-gray-800">
                  <h2 className="text-lg font-bold text-white">Configure Prediction</h2>
                </div>

                <div className="p-6 space-y-6">
                  {/* Prediction Type */}
                  <div>
                    <label className="block text-sm font-bold text-gray-900 mb-3 uppercase tracking-wide">
                      Forecast Type
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {['monthly', 'yearly', 'comparison'].map((type) => (
                        <button
                          key={type}
                          onClick={() => {
                            setPredictionType(type);
                            setResult(null);
                          }}
                          className={`px-4 py-2.5 rounded-3xl font-semibold text-sm tracking-wide transition-all ${predictionType === type
                            ? 'bg-gray-700 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                        >
                          {type === 'monthly' ? 'Single' : type === 'yearly' ? 'Annual' : 'Compare'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-gray-200 pt-6"></div>

                  {/* Product Selection */}
                  <div>
                    <label className="block text-sm font-bold text-gray-900 mb-2 uppercase tracking-wide">
                      Product
                    </label>
                    <select
                      value={selectedProduct}
                      onChange={(e) => setSelectedProduct(e.target.value)}
                      className="w-full px-4 py-3 rounded-md border-2 border-gray-900 focus:border-gray-700 outline-none bg-white text-gray-900 font-medium"
                    >
                      {products.map((product) => (
                        <option key={product.product_id} value={product.product_id}>
                          {product.product_id} - {product.product_name}
                        </option>
                      ))}
                    </select>
                    {getSelectedProduct() && (
                      <div className="mt-2 p-3 bg-gray-50 rounded-md border border-gray-200">
                        <div className="text-xs space-y-1">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Category:</span>
                            <span className="font-semibold text-gray-900">{getSelectedProduct().product_category}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Avg Monthly:</span>
                            <span className="font-semibold text-gray-900">{formatNumber(getSelectedProduct().avg_monthly_quantity)} units</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Month Selection */}
                  {predictionType !== 'yearly' && (
                    <div>
                      <label className="block text-sm font-bold text-gray-900 mb-2 uppercase tracking-wide">
                        Month
                      </label>
                      <select
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                        className="w-full px-4 py-3 rounded-md border-2 border-gray-900 focus:border-gray-700 outline-none bg-white text-gray-900 font-medium"
                      >
                        {monthNames.map((month, index) => (
                          <option key={index + 1} value={index + 1}>
                            {month}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Year Selection */}
                  <div>
                    <label className="block text-sm font-bold text-gray-900 mb-2 uppercase tracking-wide">
                      Year
                    </label>
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                      className="w-full px-4 py-3 rounded-md border-2 border-gray-900 focus:border-gray-700 outline-none bg-white text-gray-900 font-medium"
                    >
                      {years.map((year) => (
                        <option key={year} value={year}>
                          {year}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Unit Price */}
                  <div>
                    <label className="block text-sm font-bold text-gray-900 mb-2 uppercase tracking-wide">
                      Unit Price (LKR)
                    </label>
                    <input
                      type="number"
                      value={unitPrice}
                      onChange={(e) => setUnitPrice(e.target.value)}
                      step="0.01"
                      min="0"
                      placeholder="Enter price"
                      className="w-full px-4 py-3 rounded-md border-2 border-gray-900 focus:border-gray-700 outline-none text-gray-900 font-medium"
                    />
                  </div>

                  {/* Checkboxes */}
                  {predictionType !== 'comparison' && (
                    <div className="space-y-3">
                      <label className="flex items-center gap-3 cursor-pointer group">
                        <input
                          type="checkbox"
                          checked={isHoliday}
                          onChange={(e) => setIsHoliday(e.target.checked)}
                          className="w-5 h-5 rounded border-2 border-gray-900 text-gray-900 focus:ring-gray-900"
                        />
                        <span className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                          Holiday Period
                        </span>
                      </label>

                      <label className="flex items-center gap-3 cursor-pointer group">
                        <input
                          type="checkbox"
                          checked={isPromotion}
                          onChange={(e) => setIsPromotion(e.target.checked)}
                          className="w-5 h-5 rounded border-2 border-gray-900 text-gray-900 focus:ring-gray-900"
                        />
                        <span className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                          Promotion Active
                        </span>
                      </label>
                    </div>
                  )}

                  {/* Error Message */}
                  {error && (
                    <div className="p-4 bg-red-50 border-2 border-red-900 rounded-md flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-red-900 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-red-900 font-medium">{error}</span>
                    </div>
                  )}

                  {/* Predict Button */}
                  <button
                    onClick={handlePredict}
                    disabled={loading}
                    className="w-full bg-gray-900 text-white font-bold py-4 rounded-md hover:bg-gray-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-wide text-sm flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Processing...
                      </>
                    ) : (
                      <>
                        <Zap className="w-5 h-5" />
                        Generate Forecast
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Results */}
            <div className="lg:col-span-2">
              {/* Monthly Prediction Results */}
              {result && predictionType === 'monthly' && result.prediction && (
                <div className="space-y-6">
                  <div className="bg-gray-900 text-white rounded-lg p-8 border-2 border-gray-800">
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <div className="text-sm opacity-75 uppercase tracking-wide mb-1">Forecast</div>
                        <div className="text-3xl font-bold">{result.prediction.month_name} {result.prediction.year}</div>
                      </div>
                      <Package className="w-14 h-14 opacity-50" />
                    </div>

                    <div className="grid grid-cols-2 gap-8">
                      <div>
                        <div className="text-sm opacity-75 uppercase tracking-wide mb-2">Predicted Sales</div>
                        <div className="text-5xl font-bold mb-1">{formatNumber(result.prediction.predicted_quantity)}</div>
                        <div className="text-sm opacity-75">units for the month</div>
                      </div>
                      <div>
                        <div className="text-sm opacity-75 uppercase tracking-wide mb-2">Expected Revenue</div>
                        <div className="text-5xl font-bold mb-1">Rs {formatNumber(result.prediction.estimated_revenue)}</div>
                        <div className="text-sm opacity-75">@ Rs {result.prediction.unit_price} per unit</div>
                      </div>
                    </div>

                    {/* Comparison */}
                    <div className="mt-8 pt-6 border-t border-gray-700">
                      <div className="flex items-center justify-between">
                        <span className="text-sm uppercase tracking-wide opacity-75">vs Historical Average:</span>
                        <div className="flex items-center gap-2">
                          {result.prediction.vs_historical >= 0 ? (
                            <TrendingUp className="w-6 h-6 text-green-400" />
                          ) : (
                            <TrendingDown className="w-6 h-6 text-red-400" />
                          )}
                          <span className={`text-2xl font-bold ${result.prediction.vs_historical >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {result.prediction.vs_historical > 0 ? '+' : ''}{result.prediction.vs_historical}%
                          </span>
                        </div>
                      </div>
                      <div className="text-xs opacity-75 mt-2">
                        Historical average: {formatNumber(result.prediction.historical_avg)} units/month
                      </div>
                    </div>
                  </div>

                  {/* Context Information */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="border-2 border-gray-900 rounded-lg p-5">
                      <div className="text-xs font-bold text-gray-600 mb-2 uppercase tracking-wide">Season</div>
                      <div className="text-xl font-bold text-gray-900">{result.prediction.season}</div>
                    </div>

                    <div className="border-2 border-gray-900 rounded-lg p-5">
                      <div className="text-xs font-bold text-gray-600 mb-2 uppercase tracking-wide">Tourist Season</div>
                      <div className="text-xl font-bold text-gray-900">{result.prediction.tourist_season}</div>
                    </div>

                    <div className="border-2 border-gray-900 rounded-lg p-5">
                      <div className="text-xs font-bold text-gray-600 mb-2 uppercase tracking-wide">Special Events</div>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {result.prediction.holiday && (
                          <span className="px-2 py-1 bg-gray-900 text-white rounded text-xs font-bold uppercase">
                            Holiday
                          </span>
                        )}
                        {result.prediction.promotion && (
                          <span className="px-2 py-1 bg-gray-900 text-white rounded text-xs font-bold uppercase">
                            Promo
                          </span>
                        )}
                        {!result.prediction.holiday && !result.prediction.promotion && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs font-bold uppercase">
                            Normal
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Product Info */}
                  <div className="border-2 border-gray-200 rounded-lg p-6">
                    <h3 className="font-bold text-gray-900 mb-4 uppercase tracking-wide text-sm">Product Information</h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600 font-medium">Product ID:</span>
                        <span className="font-bold text-gray-900">{result.prediction.product_id}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 font-medium">Name:</span>
                        <span className="font-bold text-gray-900">{result.prediction.product_name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 font-medium">Category:</span>
                        <span className="font-bold text-gray-900">{result.prediction.product_category}</span>
                      </div>
                      {result.model_info && (
                        <div className="flex justify-between">
                          <span className="text-gray-600 font-medium">Confidence:</span>
                          <span className="font-bold text-green-600">{result.model_info.confidence}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Insight */}
                  <div className="bg-gray-50 border-2 border-gray-200 rounded-lg p-5">
                    <div className="flex items-start gap-3">
                      <Info className="w-6 h-6 text-gray-900 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold text-gray-900 mb-2 uppercase tracking-wide text-sm">Inventory Planning</div>
                        <p className="text-sm text-gray-700 leading-relaxed">
                          To meet the forecasted demand of <strong>{formatNumber(result.prediction.predicted_quantity)}</strong> units
                          for {result.prediction.month_name} {result.prediction.year}, ensure you stock at least{' '}
                          <strong className="text-gray-900">{formatNumber(Math.ceil(result.prediction.predicted_quantity * 1.1))}</strong> units
                          (including 10% safety buffer) to prevent stockouts.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Yearly Forecast Results */}
              {result && predictionType === 'yearly' && result.monthly_forecast && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-gray-900 text-white rounded-lg p-5">
                      <div className="text-xs opacity-75 uppercase tracking-wide mb-2">Annual Total</div>
                      <div className="text-3xl font-bold mb-1">
                        {formatNumber(result.summary.total_quantity)}
                      </div>
                      <div className="text-xs opacity-75">units/year</div>
                    </div>

                    <div className="bg-gray-900 text-white rounded-lg p-5">
                      <div className="text-xs opacity-75 uppercase tracking-wide mb-2">Total Revenue</div>
                      <div className="text-3xl font-bold mb-1">
                        Rs.{formatNumber(result.summary.total_revenue)}
                      </div>
                      <div className="text-xs opacity-75">projected</div>
                    </div>

                    <div className="border-2 border-gray-900 rounded-lg p-5">
                      <div className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-2">Peak Month</div>
                      <div className="text-2xl font-bold text-gray-900 mb-1">
                        {result.summary.peak_month.month_name}
                      </div>
                      <div className="text-xs text-gray-600">
                        {formatNumber(result.summary.peak_month.quantity)} units
                      </div>
                    </div>

                    <div className="border-2 border-gray-900 rounded-lg p-5">
                      <div className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-2">Low Month</div>
                      <div className="text-2xl font-bold text-gray-900 mb-1">
                        {result.summary.low_month.month_name}
                      </div>
                      <div className="text-xs text-gray-600">
                        {formatNumber(result.summary.low_month.quantity)} units
                      </div>
                    </div>
                  </div>

                  {/* Monthly Sales Chart */}
                  <div className="border-2 border-gray-900 rounded-lg p-6">
                    <h3 className="font-bold text-gray-900 mb-6 uppercase tracking-wide text-sm">Monthly Sales Forecast - {result.product_info.year}</h3>
                    <ResponsiveContainer width="100%" height={350}>
                      <AreaChart data={result.monthly_forecast}>
                        <defs>
                          <linearGradient id="colorQty" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#000000" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="#000000" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis
                          dataKey="month_name"
                          tick={{ fontSize: 11, fill: '#6b7280', fontWeight: 600 }}
                          angle={-45}
                          textAnchor="end"
                          height={100}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#6b7280', fontWeight: 600 }}
                          tickFormatter={(value) => formatNumber(value)}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#ffffff',
                            border: '2px solid #000000',
                            borderRadius: '8px',
                            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                          }}
                          formatter={(value) => [formatNumber(value) + ' units', 'Quantity']}
                          labelStyle={{ fontWeight: 'bold', color: '#000000' }}
                        />
                        <Area
                          type="monotone"
                          dataKey="predicted_quantity"
                          stroke="#000000"
                          strokeWidth={3}
                          fillOpacity={1}
                          fill="url(#colorQty)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Revenue Chart */}
                  <div className="border-2 border-gray-900 rounded-lg p-6">
                    <h3 className="font-bold text-gray-900 mb-6 uppercase tracking-wide text-sm">Monthly Revenue Forecast - {result.product_info.year}</h3>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={result.monthly_forecast}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis
                          dataKey="month_name"
                          tick={{ fontSize: 11, fill: '#6b7280', fontWeight: 600 }}
                          angle={-45}
                          textAnchor="end"
                          height={100}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#6b7280', fontWeight: 600 }}
                          tickFormatter={(value) => 'Rs. ' + formatNumber(value)}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#ffffff',
                            border: '2px solid #000000',
                            borderRadius: '8px'
                          }}
                          formatter={(value) => ['Rs. ' + formatNumber(value), 'Revenue']}
                          labelStyle={{ fontWeight: 'bold', color: '#000000' }}
                        />
                        <Line
                          type="monotone"
                          dataKey="estimated_revenue"
                          stroke="#000000"
                          strokeWidth={3}
                          dot={{ fill: '#000000', r: 5, strokeWidth: 2, stroke: '#ffffff' }}
                          activeDot={{ r: 7 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  {result.quarterly_breakdown && (
                    <div className="border-2 border-gray-200 rounded-lg p-6">
                      <h3 className="font-bold text-gray-900 mb-4 uppercase tracking-wide text-sm">Quarterly Performance</h3>
                      <div className="grid grid-cols-4 gap-4">
                        {result.quarterly_breakdown.map((quarter) => (
                          <div key={quarter.quarter} className="bg-gray-50 rounded-lg p-4 border-2 border-gray-200">
                            <div className="text-sm font-bold text-gray-600 mb-2 uppercase tracking-wide">Q{quarter.quarter}</div>
                            <div className="text-2xl font-bold text-gray-900">{formatNumber(quarter.total_quantity)}</div>
                            <div className="text-xs text-gray-600 mt-1">Rs. {formatNumber(quarter.total_revenue)}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Monthly Table */}
                  <div className="border-2 border-gray-900 rounded-lg overflow-hidden">
                    <div className="bg-gray-900 px-6 py-4">
                      <h3 className="font-bold text-white uppercase tracking-wide text-sm">Detailed Monthly Breakdown</h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gray-50 border-b-2 border-gray-900">
                            <th className="px-4 py-3 text-left text-xs font-bold text-gray-900 uppercase tracking-wide">Month</th>
                            <th className="px-4 py-3 text-right text-xs font-bold text-gray-900 uppercase tracking-wide">Quantity</th>
                            <th className="px-4 py-3 text-right text-xs font-bold text-gray-900 uppercase tracking-wide">Revenue</th>
                            <th className="px-4 py-3 text-center text-xs font-bold text-gray-900 uppercase tracking-wide">Season</th>
                            <th className="px-4 py-3 text-center text-xs font-bold text-gray-900 uppercase tracking-wide">Tourist</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.monthly_forecast.map((month) => (
                            <tr
                              key={month.month}
                              className={`
                                  border-b border-gray-100 hover:bg-gray-50 transition-colors
                                  ${month.month === result.summary.peak_month.month
                                  ? 'bg-green-50'
                                  : month.month === result.summary.low_month.month
                                    ? 'bg-red-50'
                                    : ''
                                }
                              `}
                            >
                              <td className="px-4 py-4 text-sm font-semibold text-gray-900">
                                {month.month_name}
                                {month.month === result.summary.peak_month.month && (
                                  <span className="ml-2">🔥</span>
                                )}
                              </td>
                              <td className="px-4 py-4 text-sm text-right font-bold text-gray-900">
                                {formatNumber(month.predicted_quantity)}
                              </td>
                              <td className="px-4 py-4 text-sm text-right font-semibold text-gray-700">
                                Rs.{formatNumber(month.estimated_revenue)}
                              </td>
                              <td className="px-4 py-4 text-center">
                                <span className="px-3 py-1 bg-gray-900 text-white rounded text-xs font-bold uppercase tracking-wide">
                                  {month.season}
                                </span>
                              </td>
                              <td className="px-4 py-4 text-center">
                                <span
                                  className={`
                                      px-3 py-1 rounded text-xs font-bold uppercase tracking-wide
                                      ${month.tourist_season === 'High'
                                      ? 'bg-green-100 text-green-900'
                                      : month.tourist_season === 'Medium'
                                        ? 'bg-yellow-100 text-yellow-900'
                                        : 'bg-gray-100 text-gray-900'
                                    }
                                  `}
                                >
                                  {month.tourist_season}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="bg-gray-900 text-white font-bold border-t-2 border-gray-800">
                            <td className="px-4 py-4 text-sm uppercase tracking-wide">Total</td>
                            <td className="px-4 py-4 text-sm text-right">
                              {formatNumber(result.summary.total_quantity)}
                            </td>
                            <td className="px-4 py-4 text-sm text-right">
                              Rs. {formatNumber(result.summary.total_revenue)}
                            </td>
                            <td colSpan="2" className="px-4 py-4 text-sm text-center opacity-75">
                              Avg: {formatNumber(result.summary.average_monthly_quantity)} units/month
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                  {/* Insights */}
                  <div className="bg-gray-50 border-2 border-gray-200 rounded-lg p-6">
                    <h3 className="font-bold text-gray-900 mb-4 uppercase tracking-wide text-sm flex items-center gap-2">
                      <Activity className="w-5 h-5" />
                      Strategic Insights
                    </h3>
                    <div className="space-y-4 text-sm">
                      <div className="flex items-start gap-3">
                        <div className="w-2 h-2 bg-gray-900 rounded-full mt-2 flex-shrink-0"></div>
                        <span className="text-gray-700 leading-relaxed">
                          <strong className="text-gray-900">Peak Planning:</strong> Prepare inventory of{' '}
                          <strong className="text-gray-900">{formatNumber(Math.ceil(result.summary.peak_month.quantity * 1.2))}</strong> units
                          before {result.summary.peak_month.month_name} (peak month + 20% buffer).
                        </span>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-2 h-2 bg-gray-900 rounded-full mt-2 flex-shrink-0"></div>
                        <span className="text-gray-700 leading-relaxed">
                          <strong className="text-gray-900">Seasonal Variation:</strong> {result.summary.seasonal_variation}x difference
                          between peak and low months - adjust procurement cycles accordingly.
                        </span>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-2 h-2 bg-gray-900 rounded-full mt-2 flex-shrink-0"></div>
                        <span className="text-gray-700 leading-relaxed">
                          <strong className="text-gray-900">Annual Revenue:</strong> Expected total of{' '}
                          <strong className="text-gray-900">Rs. {formatNumber(result.summary.total_revenue)}</strong> for {result.product_info.year}.
                        </span>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-2 h-2 bg-gray-900 rounded-full mt-2 flex-shrink-0"></div>
                        <span className="text-gray-700 leading-relaxed">
                          <strong className="text-gray-900">Low Season Strategy:</strong> Consider promotions during {result.summary.low_month.month_name}
                          to boost sales above {formatNumber(result.summary.low_month.quantity)} units.
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {result && predictionType === 'comparison' && result.scenarios && (
                <div className="space-y-6">
                  {/* Comparison Chart */}
                  <div className="border-2 border-gray-900 rounded-lg p-6">
                    <h3 className="font-bold text-gray-900 mb-6 uppercase tracking-wide text-sm">
                      Scenario Comparison - {result.product_info.month_name} {result.product_info.year}
                    </h3>
                    <ResponsiveContainer width="100%" height={350}>
                      <BarChart data={result.scenarios}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis
                          dataKey="scenario"
                          tick={{ fontSize: 11, fill: '#6b7280', fontWeight: 600 }}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#6b7280', fontWeight: 600 }}
                          tickFormatter={(value) => formatNumber(value)}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#ffffff',
                            border: '2px solid #000000',
                            borderRadius: '8px'
                          }}
                          formatter={(value) => [formatNumber(value) + ' units', 'Quantity']}
                          labelStyle={{ fontWeight: 'bold', color: '#000000' }}
                        />
                        <Bar dataKey="predicted_quantity" fill="#000000" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="border-2 border-gray-900 rounded-lg p-5">
                      <div className="text-xs font-bold text-gray-600 mb-2 uppercase tracking-wide">Holiday Impact</div>
                      <div className="text-4xl font-bold text-gray-900 mb-1">
                        +{result.impact_analysis.holiday_impact}%
                      </div>
                      <div className="text-xs text-gray-600">
                        +{formatNumber((result.scenarios[0].predicted_quantity * result.impact_analysis.holiday_impact / 100))} units
                      </div>
                    </div>

                    <div className="border-2 border-gray-900 rounded-lg p-5">
                      <div className="text-xs font-bold text-gray-600 mb-2 uppercase tracking-wide">Promotion Impact</div>
                      <div className="text-4xl font-bold text-gray-900 mb-1">
                        +{result.impact_analysis.promotion_impact}%
                      </div>
                      <div className="text-xs text-gray-600">
                        +{formatNumber((result.scenarios[0].predicted_quantity * result.impact_analysis.promotion_impact / 100))} units
                      </div>
                    </div>

                    <div className="border-2 border-gray-900 rounded-lg p-5">
                      <div className="text-xs font-bold text-gray-600 mb-2 uppercase tracking-wide">Combined Impact</div>
                      <div className="text-4xl font-bold text-gray-900 mb-1">
                        +{result.impact_analysis.combined_impact}%
                      </div>
                      <div className="text-xs text-gray-600">
                        +{formatNumber((result.scenarios[0].predicted_quantity * result.impact_analysis.combined_impact / 100))} units
                      </div>
                    </div>
                  </div>

                  {/* Scenario Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {result.scenarios.map((scenario, index) => (
                      <div key={index} className={`rounded-lg p-6 border-2 ${index === 0 ? 'bg-gray-50 border-gray-300' :
                        index === 3 ? 'bg-gray-900 text-white border-gray-800' :
                          'border-gray-900'
                        }`}>
                        <div className="flex items-center justify-between mb-4">
                          <h4 className={`font-bold text-lg uppercase tracking-wide ${index === 3 ? 'text-white' : 'text-gray-900'
                            }`}>
                            {scenario.scenario}
                          </h4>
                          <div className="flex gap-2">
                            {scenario.holiday && (
                              <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${index === 3 ? 'bg-white text-gray-900' : 'bg-gray-900 text-white'
                                }`}>
                                Holiday
                              </span>
                            )}
                            {scenario.promotion && (
                              <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${index === 3 ? 'bg-white text-gray-900' : 'bg-gray-900 text-white'
                                }`}>
                                Promo
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <span className={`text-sm font-medium ${index === 3 ? 'opacity-75' : 'text-gray-600'}`}>
                              Monthly Quantity:
                            </span>
                            <span className={`text-3xl font-bold ${index === 3 ? 'text-white' : 'text-gray-900'}`}>
                              {formatNumber(scenario.predicted_quantity)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className={`text-sm font-medium ${index === 3 ? 'opacity-75' : 'text-gray-600'}`}>
                              Expected Revenue:
                            </span>
                            <span className={`text-xl font-bold ${index === 3 ? 'text-white' : 'text-gray-900'}`}>
                              Rs. {formatNumber(scenario.estimated_revenue)}
                            </span>
                          </div>
                          {index > 0 && (
                            <div className={`pt-3 border-t ${index === 3 ? 'border-gray-700' : 'border-gray-300'}`}>
                              <div className="flex justify-between items-center">
                                <span className={`text-xs font-medium uppercase tracking-wide ${index === 3 ? 'opacity-75' : 'text-gray-600'}`}>
                                  vs Normal:
                                </span>
                                <span className={`text-sm font-bold ${index === 3 ? 'text-green-400' : 'text-green-600'}`}>
                                  +{formatNumber(scenario.predicted_quantity - result.scenarios[0].predicted_quantity)} units
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Context Info */}
                  <div className="border-2 border-gray-200 rounded-lg p-6">
                    <h3 className="font-bold text-gray-900 mb-4 uppercase tracking-wide text-sm">Scenario Context</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div className="flex flex-col">
                        <span className="text-gray-600 font-medium mb-1">Product:</span>
                        <span className="font-bold text-gray-900">{result.product_info.product_id}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-gray-600 font-medium mb-1">Season:</span>
                        <span className="font-bold text-gray-900">{result.product_info.season}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-gray-600 font-medium mb-1">Tourist Season:</span>
                        <span className="font-bold text-gray-900">{result.product_info.tourist_season}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-gray-600 font-medium mb-1">Unit Price:</span>
                        <span className="font-bold text-gray-900">Rs. {result.product_info.unit_price}</span>
                      </div>
                    </div>
                  </div>

                  {/* Recommendation */}
                  <div className="bg-gray-50 border-2 border-gray-200 rounded-lg p-6">
                    <div className="flex items-start gap-3">
                      <Info className="w-6 h-6 text-gray-900 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold text-gray-900 mb-2 uppercase tracking-wide text-sm">Strategic Recommendation</div>
                        <p className="text-sm text-gray-700 leading-relaxed">
                          {result.impact_analysis.combined_impact > 30 ? (
                            <>
                              Running both holiday specials and promotions together in {result.product_info.month_name} could
                              increase sales by <strong className="text-gray-900">{result.impact_analysis.combined_impact}%</strong>,
                              reaching <strong className="text-gray-900">{formatNumber(result.scenarios[3].predicted_quantity)}</strong> units.
                              This aggressive strategy can maximize revenue during peak periods.
                            </>
                          ) : (
                            <>
                              Individual promotions show moderate impact (+{result.impact_analysis.promotion_impact}%).
                              Consider strategic timing of promotions during the {result.product_info.season.toLowerCase()} season
                              to leverage {result.product_info.tourist_season.toLowerCase()} tourist activity.
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Empty State */}
              {!result && !loading && (
                <div className="border-2 border-gray-200 rounded-lg p-12 text-center">
                  <div className="inline-flex items-center justify-center w-20 h-20 bg-gray-900 rounded-lg mb-6">
                    <BarChart3 className="w-10 h-10 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3 uppercase tracking-wide">
                    Ready to Forecast
                  </h3>
                  <p className="text-gray-600 max-w-md mx-auto mb-6 leading-relaxed">
                    Configure your parameters and generate AI-powered sales forecasts with temporal trends.
                    Get actionable insights for strategic inventory planning.
                  </p>
                  <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto">
                    <div className="p-4 bg-gray-50 rounded-lg border-2 border-gray-200">
                      <div className="w-3 h-3 bg-gray-900 rounded-full mx-auto mb-2"></div>
                      <span className="text-xs font-bold text-gray-900 uppercase tracking-wide">Monthly</span>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg border-2 border-gray-200">
                      <div className="w-3 h-3 bg-gray-900 rounded-full mx-auto mb-2"></div>
                      <span className="text-xs font-bold text-gray-900 uppercase tracking-wide">Annual</span>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg border-2 border-gray-200">
                      <div className="w-3 h-3 bg-gray-900 rounded-full mx-auto mb-2"></div>
                      <span className="text-xs font-bold text-gray-900 uppercase tracking-wide">Compare</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  );
};
export default SalesPrediction;