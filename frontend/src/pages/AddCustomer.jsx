import React from "react";
import { useNavigate } from "react-router-dom";
import PageLayout from "../components/PageLayout";
import CustomerForm from "../components/CustomerForm";

const AddCustomer = () => {
  const navigate = useNavigate();

  const handleCustomerAdded = () => {
    navigate("/admin-dashboard/customers"); 
  };

  return (
    <PageLayout 
      title="Add Customer"
      description="Register a new distributor customer to the system"
    >
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
          <CustomerForm onCustomerAdded={handleCustomerAdded} />
        </div>
      </div>
    </PageLayout>
  );
};

export default AddCustomer;