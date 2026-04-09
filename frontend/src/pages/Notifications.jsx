import React, { useEffect, useState } from "react";
import PageLayout from "../components/PageLayout";
import axios from "axios";
import API_BASE_URL from "../config";
import toast from "react-hot-toast";
import { FaTrash, FaCheckCircle, FaExclamationTriangle, FaClock, FaInfoCircle } from "react-icons/fa";

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = async (p = 1) => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/api/notifications/get?page=${p}&limit=10`);
      if (res.data.success) {
        setNotifications(res.data.notifications);
        setTotalPages(res.data.totalPages);
      }
    } catch (err) {
      toast.error("Failed to fetch notifications");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications(page);
  }, [page]);

  const markAsRead = async (id) => {
    try {
      await axios.put(`${API_BASE_URL}/api/notifications/mark-read/${id}`);
      setNotifications(prev =>
        prev.map(n => (n._id === id ? { ...n, isRead: true } : n))
      );
      toast.success("Marked as read");
    } catch (err) {
      toast.error("Failed");
    }
  };

  const deleteNotification = async (id) => {
    try {
      await axios.delete(`${API_BASE_URL}/api/notifications/delete/${id}`);
      setNotifications(prev => prev.filter(n => n._id !== id));
      toast.success("Notification deleted");
    } catch (err) {
      toast.error("Failed to delete");
    }
  };

  const iconForType = (type) => {
    if (type === "LOW_STOCK") return <FaInfoCircle className="text-red-600 text-xl" />;
    if (type === "EXPIRY") return <FaClock className="text-yellow-600 text-xl" />;
    if (type === "PAYMENT_DUE") return <FaExclamationTriangle className="text-orange-600 text-xl" />;
    return <FaCheckCircle className="text-gray-500 text-xl" />;
  };

  return (
    <PageLayout title="Notifications" description="View stock, expiry, and payment alerts">
      <div className="max-w-5xl mx-auto">

        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-gray-800">Notifications</h3>
        </div>

        <div className="bg-white shadow-xl rounded-xl overflow-hidden border border-gray-200">
          {loading ? (
            <div className="p-10 text-center text-gray-500">Loading...</div>
          ) : notifications.length === 0 ? (
            <div className="p-10 text-center text-gray-400">No notifications</div>
          ) : (
            <div className="divide-y divide-gray-200 max-h-[550px] overflow-y-auto custom-scrollbar">
              {notifications.map((n) => (
                <div
                  key={n._id}
                  className={`flex items-start gap-4 p-4 transition-all ${n.isRead ? "bg-gray-50" : "bg-white"
                    } hover:bg-gray-100`}
                >
                  <div className="mt-1">{iconForType(n.type)}</div>

                  {/* Content */}
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <h4 className="font-semibold text-gray-800">{n.title}</h4>

                      {!n.isRead && <span className="w-3 h-3 bg-red-600 rounded-full"></span>}
                    </div>

                    <p className="text-sm text-gray-600 mt-1">{n.message}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3">
                    {!n.isRead && (
                      <button
                        onClick={() => markAsRead(n._id)}
                        className="text-blue-600 hover:text-blue-800 text-sm"
                      >
                        Mark Read
                      </button>
                    )}

                    <button
                      onClick={() => deleteNotification(n._id)}
                      className="text-red-600 hover:text-red-800 text-sm flex items-center"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-center gap-3 mt-6">
          <button
            className="px-4 py-2 bg-gray-200 rounded-lg disabled:opacity-50"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            Prev
          </button>

          <span className="px-4 py-2">{page} / {totalPages}</span>

          <button
            className="px-4 py-2 bg-gray-200 rounded-lg disabled:opacity-50"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            Next
          </button>
        </div>
      </div>
    </PageLayout>
  );
};

export default Notifications;