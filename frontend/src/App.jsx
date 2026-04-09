import React from 'react'
import { Routes, Route } from 'react-router'
import { Toaster } from 'react-hot-toast'
import 'react-toastify/dist/ReactToastify.css'
import { ToastContainer } from 'react-toastify'
import Login from './pages/Login'
import AdminDashboard from './pages/AdminDashboard'
import PrivateRoutes from './utils/PrivateRoutes'
import 'prosemirror-view/style/prosemirror.css'
import Home from './pages/Home'
import Customers from './pages/Customers'
import Products from './pages/Products'
import Transactions from './pages/Transactions'
import Payments from './pages/Payments'
import Profile from './pages/Profile'
import AddCustomer from './pages/AddCustomer'
import AddProduct from './pages/AddProduct'
import AddTransaction from './pages/AddTransaction'
import AddPayment from './pages/AddPayment'
import SalesPrediction from './pages/SalesPrediction'
import CustomerRankings from './pages/CustomerRankings'
import Notifications from './pages/Notifications'
import ViewCustomer from './pages/ViewCustomer'
import CustomerHistory from './pages/CustomerHistory'
import Returns from './pages/Returns'
import AddReturn from './pages/AddReturn'

const App = () => {
  return (
    <div className='transition-colors duration-500'>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            padding: '16px',
            borderRadius: '12px',
            borderColor: '#f59e0b',
            background: '#000',
            color: '#fff',
            boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
          },
          success: {
            iconTheme: {
              primary: '#22c55e',
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      />
      <Routes>
        <Route path='/' element={<Login />}></Route>
        <Route path='/admin-dashboard' element={
          <PrivateRoutes>
            <AdminDashboard />
          </PrivateRoutes>
        }>
          <Route path='/admin-dashboard/home' element={<Home />} />
          <Route path='/admin-dashboard/customers' element={<Customers />} />
          <Route path='/admin-dashboard/add-customer' element={<AddCustomer />} />
          <Route path='/admin-dashboard/customers/:id' element={<ViewCustomer />} />
          <Route path='/admin-dashboard/customer-history' element={<CustomerHistory />} />
          <Route path='/admin-dashboard/products' element={<Products />} />
          <Route path='/admin-dashboard/add-product' element={<AddProduct />} />
          <Route path='/admin-dashboard/transactions' element={<Transactions />} />
          <Route path='/admin-dashboard/add-transaction' element={<AddTransaction />} />
          <Route path='/admin-dashboard/payments' element={<Payments />} />
          <Route path='/admin-dashboard/add-payment' element={<AddPayment />} />
          <Route path='/admin-dashboard/returns' element={<Returns />} />
          <Route path='/admin-dashboard/returns/add' element={<AddReturn />} />
          <Route path='/admin-dashboard/returns/edit/:id' element={<AddReturn />} />
          <Route path='/admin-dashboard/sales-prediction' element={<SalesPrediction />} />
          <Route path='/admin-dashboard/customer-ranking' element={<CustomerRankings />} />
          <Route path='/admin-dashboard/notifications' element={<Notifications />} />
          <Route path='/admin-dashboard/profile' element={<Profile />} />
        </Route>
      </Routes>
      <ToastContainer />
    </div>

  )
}

export default App
