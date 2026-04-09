import React, { useEffect, useState } from "react";
import axios from "axios";
import API_BASE_URL from "../config";
import { useNavigate } from "react-router-dom";
import { FaEye, FaSearch } from "react-icons/fa";

const CustomerTable = () => {
  const [customers, setCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/api/customers/get`);
      if (res.data.success) {
        setCustomers(res.data.customers);
        setFilteredCustomers(res.data.customers);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  useEffect(() => {
    const filtered = customers.filter(customer =>
      customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.phone.includes(searchTerm) ||
      customer.address.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredCustomers(filtered);
  }, [searchTerm, customers]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-12">
        <div className="flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-black mb-4"></div>
            <p className="text-gray-600">Loading customers...</p>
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
            placeholder="Search by name, phone, or address..."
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
              <th className="py-4 px-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                Customer Name
              </th>
              <th className="py-4 px-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                Phone
              </th>
              <th className="py-4 px-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                Address
              </th>
              <th className="py-4 px-6 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                Joined Date
              </th>
              <th className="py-4 px-6 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">
                Total Due
              </th>
              <th className="py-4 px-6 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {filteredCustomers.length > 0 ? (
              filteredCustomers.map((c, idx) => (
                <tr
                  key={c._id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="py-4 px-6">
                    <div className="font-semibold text-gray-900">{c.name}</div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="text-gray-600">{c.phone}</div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="text-gray-600 max-w-xs truncate">{c.address}</div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="text-gray-600">
                      {new Date(c.joined).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </div>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className={`font-bold ${c.totalDue > 0 ? 'text-red-600' : 'text-green-600'}`}>
                      Rs {c.totalDue?.toFixed(2) || "0.00"}
                    </div>
                  </td>
                  <td className="py-4 px-6 text-center">
                    <button
                      onClick={() => navigate(`/admin-dashboard/customers/${c._id}`)}
                      className="inline-flex items-center gap-2 bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-all duration-300 font-medium text-sm shadow-md hover:shadow-lg"
                    >
                      <FaEye />
                      View
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="text-center py-12">
                  <div className="text-gray-400">
                    <div className="text-4xl mb-2">📭</div>
                    <p className="text-lg font-medium">No customers found</p>
                    <p className="text-sm">Try adjusting your search criteria</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {filteredCustomers.length > 0 && (
        <div className="p-4 bg-gray-50 border-t border-gray-100">
          <p className="text-sm text-gray-600 text-center">
            Showing <span className="font-semibold text-gray-900">{filteredCustomers.length}</span> of <span className="font-semibold text-gray-900">{customers.length}</span> customers
          </p>
        </div>
      )}
    </div>
  );
};

export default CustomerTable;