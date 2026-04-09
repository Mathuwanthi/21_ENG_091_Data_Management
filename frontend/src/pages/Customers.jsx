import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/PageLayout';
import CustomerTable from '../components/CustomerTable';
import { FaPlus } from 'react-icons/fa';

const Customers = () => {
  const [refresh, setRefresh] = useState(false);
  const navigate = useNavigate();

  return (
    <PageLayout
      title="Customers"
      description="Manage your distributor customers, view their details, and track payment status."
    >
      <div className="flex justify-end mb-6">
        <button
          className="flex items-center gap-2 bg-black text-white px-6 py-3 rounded-xl font-semibold hover:bg-gray-800 transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105"
          onClick={() => navigate('/admin-dashboard/add-customer')}
        >
          <FaPlus />
          Add Customer
        </button>
      </div>

      <div className="flex gap-6">
        <div className="flex-1">
          <CustomerTable refresh={refresh} />
        </div>
      </div>
    </PageLayout>
  );
};

export default Customers;