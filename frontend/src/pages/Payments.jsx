import React from "react";
import { useNavigate } from "react-router-dom";
import PageLayout from "../components/PageLayout";
import PaymentTable from "../components/PaymentTable";
import { FaPlus } from "react-icons/fa";

const Payments = () => {
  const navigate = useNavigate();

  return (
    <PageLayout 
      title="Payments" 
      description="Track and manage customer payments, view payment history, and record new transactions."
    >
      <div className="flex justify-end mb-6">
        <button 
          className="flex items-center gap-2 bg-black text-white px-6 py-3 rounded-xl font-semibold hover:bg-gray-800 transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105"
          onClick={() => navigate("/admin-dashboard/add-payment")}
        >
          <FaPlus />
          Add Payment
        </button>
      </div>

      <div className="flex gap-6">
        <div className="flex-1">
          <PaymentTable />
        </div>
      </div>
    </PageLayout>
  );
};

export default Payments;