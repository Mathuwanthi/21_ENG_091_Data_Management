import React, { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router";
import {
    FaSignOutAlt, FaBoxOpen, FaUsers, FaExchangeAlt,
    FaMoneyBillWave, FaChartLine, FaUser, FaChartBar, FaBell,
    FaChevronDown, FaChevronRight, FaHistory, FaUndo
} from "react-icons/fa";
import logo from "../assets/logo.jpg";
import axios from "axios";
import API_BASE_URL from "../config";

const Sidebar = ({ isOpen, toggleSidebar, isMobile, setShowLogoutModal }) => {
    const sidebarRef = useRef();
    const [notificationCount, setNotificationCount] = useState(0);

    const [openCustomer, setOpenCustomer] = useState(true);
    const [openProduct, setOpenProduct] = useState(true);

    const handleLogoutClick = () => {
        setShowLogoutModal(true);
        if (isMobile) toggleSidebar(false);
    };

    // Unread notifications polling
    useEffect(() => {
        const fetchUnread = async () => {
            try {
                const res = await axios.get(`${API_BASE_URL}/api/notifications/unread-count`);
                if (res.data.success) setNotificationCount(res.data.count);
            } catch (err) {
                console.error("Error fetching notifications:", err);
            }
        };

        fetchUnread();
        const interval = setInterval(fetchUnread, 5000);
        return () => clearInterval(interval);
    }, []);

    const linkClass = (isActive) =>
        isActive
            ? "flex items-center gap-4 px-4 py-2 bg-white/20 rounded-xl text-white font-medium"
            : "flex items-center gap-4 px-4 py-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition";

    const handleLinkClick = () => {
        if (isMobile) toggleSidebar(false);
    };

    return (
        <div
            ref={sidebarRef}
            className={`fixed top-0 left-0 z-50 h-screen lg:static w-64 flex-shrink-0 
      bg-gradient-to-r from-zinc-800 via-zinc-900 to-black shadow-xl transition-all duration-300
      ${isMobile ? (isOpen ? "translate-x-0" : "-translate-x-full") : ""}`}
        >
            <div className="flex flex-col justify-between h-full overflow-y-auto">

                {/* Logo */}
                <div>
                    <div className="flex items-center gap-3 px-6 py-6">
                        <img src={logo} alt="Logo" className="h-10 w-10 rounded-lg object-cover" />
                        {!isMobile && (
                            <h2 className="text-2xl font-bold text-white">Stock Master</h2>
                        )}
                    </div>

                    {/* Home */}
                    <NavLink
                        to="/admin-dashboard/home"
                        className={({ isActive }) => linkClass(isActive)}
                        onClick={handleLinkClick}
                    >
                        <FaChartLine /> Home
                    </NavLink>

                    {/* Customer Folder */}
                    <div className="mt-2">
                        <button
                            className="flex items-center justify-between w-full px-4 py-2 text-white hover:text-gray-400"
                            onClick={() => setOpenCustomer(!openCustomer)}
                        >
                            <span className="flex items-center gap-2">
                                <FaUsers /> Customer
                            </span>
                            {openCustomer ? <FaChevronDown /> : <FaChevronRight />}
                        </button>

                        {openCustomer && (
                            <div className="ml-6 space-y-1 border-l border-gray-700 pl-3">
                                <NavLink
                                    to="/admin-dashboard/customers"
                                    className={({ isActive }) => linkClass(isActive)}
                                    onClick={handleLinkClick}
                                >
                                    <FaUsers /> Customers
                                </NavLink>

                                <NavLink
                                    to="/admin-dashboard/payments"
                                    className={({ isActive }) => linkClass(isActive)}
                                    onClick={handleLinkClick}
                                >
                                    <FaMoneyBillWave /> Payments
                                </NavLink>

                                <NavLink
                                    to="/admin-dashboard/customer-ranking"
                                    className={({ isActive }) => linkClass(isActive)}
                                    onClick={handleLinkClick}
                                >
                                    <FaChartLine /> Customer Rankings
                                </NavLink>

                                <NavLink
                                    to="/admin-dashboard/customer-history"
                                    className={({ isActive }) => linkClass(isActive)}
                                    onClick={handleLinkClick}
                                >
                                    <FaHistory /> Customer History
                                </NavLink>
                            </div>
                        )}
                    </div>

                    {/* Product Folder */}
                    <div className="mt-2">
                        <button
                            className="flex items-center justify-between w-full px-4 py-2 text-white hover:text-gray-400"
                            onClick={() => setOpenProduct(!openProduct)}
                        >
                            <span className="flex items-center gap-2">
                                <FaBoxOpen /> Products
                            </span>
                            {openProduct ? <FaChevronDown /> : <FaChevronRight />}
                        </button>

                        {openProduct && (
                            <div className="ml-6 space-y-1 border-l border-gray-700 pl-3">
                                <NavLink
                                    to="/admin-dashboard/products"
                                    className={({ isActive }) => linkClass(isActive)}
                                    onClick={handleLinkClick}
                                >
                                    <FaBoxOpen /> Products
                                </NavLink>

                                <NavLink
                                    to="/admin-dashboard/transactions"
                                    className={({ isActive }) => linkClass(isActive)}
                                    onClick={handleLinkClick}
                                >
                                    <FaExchangeAlt /> Transactions
                                </NavLink>


                                <NavLink
                                    to="/admin-dashboard/returns"
                                    className={({ isActive }) => linkClass(isActive)}
                                    onClick={handleLinkClick}
                                >
                                    <FaUndo /> Returns
                                </NavLink>

                                <NavLink
                                    to="/admin-dashboard/sales-prediction"
                                    className={({ isActive }) => linkClass(isActive)}
                                    onClick={handleLinkClick}
                                >
                                    <FaChartBar /> Sales Prediction
                                </NavLink>
                            </div>
                        )}
                    </div>

                    <div className="mt-2">
                        <NavLink
                            to="/admin-dashboard/notifications"
                            className={({ isActive }) => linkClass(isActive)}
                            onClick={handleLinkClick}
                        >
                            <div className="relative flex items-center gap-4">
                                <FaBell /> Notifications
                                {notificationCount > 0 && (
                                    <span className="relative -right-10 bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                                        {notificationCount}
                                    </span>
                                )}
                            </div>
                        </NavLink>
                    </div>

                    {/* Profile */}
                    <div className="mt-2">
                        <NavLink
                            to="/admin-dashboard/profile"
                            className={({ isActive }) => linkClass(isActive)}
                            onClick={handleLinkClick}
                        >
                            <FaUser /> Profile
                        </NavLink>
                    </div>
                </div>

                {/* Logout */}
                <div className="px-6 py-6">
                    <button
                        onClick={handleLogoutClick}
                        className="flex items-center gap-4 text-gray-300 hover:text-white hover:bg-white/10 px-4 py-2 rounded-md transition"
                    >
                        <FaSignOutAlt /> Logout
                    </button>
                </div>

            </div>
        </div>
    );
};

export default Sidebar;