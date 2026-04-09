import React, { useState } from 'react';
import PageLayout from '../components/PageLayout';
import StockMovementTable from '../components/StockMovementTable';

const StockMovements = () => {
  return (
    <PageLayout 
      title="Stock Movements" 
      description="Track and manage product returns from customers with detailed movement history."
    >
      <div className="flex flex-col gap-6">
        <StockMovementTable />
      </div>
    </PageLayout>
  );
};

export default StockMovements;