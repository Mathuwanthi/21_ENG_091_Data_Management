import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/PageLayout';
import TransactionsTable from '../components/TransactionsTable';
import { FaPlus } from 'react-icons/fa';

const Transactions = () => {
  const [refresh, setRefresh] = useState(false);
  const navigate = useNavigate();

  return (
    <PageLayout 
      title="Transactions" 
      description="View and manage all sales transactions, track order status, and payment details."
    >
      <div className="flex justify-end mb-6">
        <button
          className="flex items-center gap-2 bg-black text-white px-6 py-3 rounded-xl font-semibold hover:bg-gray-800 transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105"
          onClick={() => navigate('/admin-dashboard/add-transaction')}
        >
          <FaPlus />
          Add Transaction
        </button>
      </div>

      <div className="flex gap-6">
        <div className="flex-1">
          <TransactionsTable refresh={refresh} />
        </div>
      </div>
    </PageLayout>
  );
};

export default Transactions;