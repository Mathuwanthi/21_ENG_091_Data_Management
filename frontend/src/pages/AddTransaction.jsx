import React from "react";
import { useNavigate } from "react-router-dom";
import PageLayout from "../components/PageLayout";
import TransactionsForm from "../components/TransactionsForm";

const AddTransaction = () => {
  const navigate = useNavigate();

  const handleTransactionAdded = () => {
    navigate("/admin-dashboard/transactions");
  };

  return (
    <PageLayout 
      title="Add Transaction" 
      description="Record a new sales transaction with customer and product details"
    >
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
          <TransactionsForm onTransactionAdded={handleTransactionAdded} />
        </div>
      </div>
    </PageLayout>
  );
};

export default AddTransaction;