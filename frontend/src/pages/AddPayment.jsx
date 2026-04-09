import React from "react";
import { useNavigate } from "react-router-dom";
import PageLayout from "../components/PageLayout";
import PaymentForm from "../components/PaymentForm";

const AddPayment = () => {
  const navigate = useNavigate();

  const handlePaymentAdded = () => {
    navigate("/admin-dashboard/payments");
  };

  return (
    <PageLayout 
      title="Add Payment" 
      description="Record a new payment transaction from a customer"
    >
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
          <PaymentForm onPaymentAdded={handlePaymentAdded} />
        </div>
      </div>
    </PageLayout>
  );
};

export default AddPayment;