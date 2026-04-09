import React from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/PageLayout';
import ProductTable from '../components/ProductTable';
import { FaPlus } from 'react-icons/fa';

const Products = () => {
  const navigate = useNavigate();

  return (
    <PageLayout
      title="Products"
      description="Manage your inventory, track stock levels, and update product information efficiently."
    >
      <div className="flex justify-end mb-6">
        <button 
          className="flex items-center gap-2 bg-black text-white px-6 py-3 rounded-xl font-semibold hover:bg-gray-800 transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105"
          onClick={() => navigate('/admin-dashboard/add-product')}
        >
          <FaPlus />
          Add Product
        </button>
      </div>

      <div className="flex gap-6">
        <div className="flex-1">
          <ProductTable />
        </div>
      </div>
    </PageLayout>
  );
};

export default Products;