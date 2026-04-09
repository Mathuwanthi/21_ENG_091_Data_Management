import React from "react";
import { useNavigate } from "react-router-dom";
import PageLayout from "../components/PageLayout";
import ReturnTable from "../components/ReturnTable";
import { FaPlus } from "react-icons/fa";

const Returns = () => {
    const navigate = useNavigate();

    return (
        <PageLayout
            title="Returns"
            description="Manage customer returns, process refunds, and track returned inventory."
        >
            <div className="flex justify-end mb-6">
                <button
                    className="flex items-center gap-2 bg-black text-white px-6 py-3 rounded-xl font-semibold hover:bg-gray-800 transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105"
                    onClick={() => navigate("/admin-dashboard/returns/add")}
                >
                    <FaPlus />
                    Add Return
                </button>
            </div>

            <div className="flex gap-6">
                <div className="flex-1">
                    <ReturnTable />
                </div>
            </div>
        </PageLayout>
    );
};

export default Returns;
