import React from "react";
import { useNavigate } from "react-router-dom";
import PageLayout from "../components/PageLayout";
import StockMovementForm from "../components/StockMovementForm";

const AddStockMovement = () => {
  const navigate = useNavigate();

  const handleStockAdded = () => {
    navigate("/admin-dashboard/stock-movements");
  };

  return (
    <PageLayout
      title="Add Stock Movement"
      description="Record product returns from customers"
    >
      <div className="max-w-3xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
          <StockMovementForm onStockAdded={handleStockAdded} />
        </div>
      </div>
    </PageLayout>
  );
};

export default AddStockMovement;