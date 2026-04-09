import React from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/PageLayout';
import ProductForm from '../components/ProductForm';

const AddProduct = () => {
  const navigate = useNavigate();

  const handleProductAdded = () => {
    navigate('/admin-dashboard/products');
  };

  return (
    <PageLayout 
      title="Add Product" 
      description="Register a new product to your inventory with batch information"
    >
      <div className="max-w-3xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
          <ProductForm onProductAdded={handleProductAdded} />
        </div>
      </div>
    </PageLayout>
  );
};

export default AddProduct;