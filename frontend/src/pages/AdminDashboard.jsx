import React, { useState, useEffect, useContext } from 'react'
import { Outlet } from 'react-router'
import Sidebar from '../components/SideBar'
import { FaBars, FaArrowRight, FaInfoCircle } from 'react-icons/fa'
import { AuthContext } from '../context/AuthContext'
import logo from '../assets/logo.jpg'

const Dashboard = () => {
  const [isSidebarOpen, setSidebarOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [showLogoutModal, setShowLogoutModal] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const { logout } = useContext(AuthContext)

  const toggleSidebar = (open) => {
    setSidebarOpen(open !== undefined ? open : !isSidebarOpen)
  }

  const confirmLogout = () => {
    setIsLoggingOut(true)
    setTimeout(() => {
      setShowLogoutModal(false)
      logout()
    }, 1500)
  }

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024)
      if (window.innerWidth >= 1024) setSidebarOpen(true)
    }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return (
    <div className="flex min-h-screen bg-white relative">
      {!isMobile && (
        <Sidebar
          isOpen={isSidebarOpen}
          toggleSidebar={toggleSidebar}
          isMobile={isMobile}
          showLogoutModal={showLogoutModal}
          setShowLogoutModal={setShowLogoutModal}
        />
      )}

      {isMobile && (
        <div className="fixed top-0 left-0 w-full z-40 bg-black flex items-center justify-between px-4 py-3 shadow-md">
          <div className="flex items-center gap-2">
            <img src={logo} alt="Logo" className="h-8 w-8 rounded" />
            <h1 className="font-bold text-lg text-white">
              Stock Master
            </h1>
          </div>
          <button
            onClick={() => toggleSidebar()}
            className="text-2xl p-2 text-gray-300 hover:scale-105 transition"
          >
            <FaBars />
          </button>
        </div>
      )}

      {isMobile && (
        <Sidebar
          isOpen={isSidebarOpen}
          toggleSidebar={toggleSidebar}
          isMobile={isMobile}
          showLogoutModal={showLogoutModal}
          setShowLogoutModal={setShowLogoutModal}
        />
      )}

      {/* Main Content */}
      <div
        className={`flex-1 transition-all duration-300 ${isMobile ? 'pt-16' : 'ml-0'}`}
      >
        <Outlet />
      </div>

      {/* Logout Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center transition-all">
          <div className="relative bg-black text-white w-96 rounded-2xl p-8 shadow-2xl border border-gray-700">
            <div className="flex flex-col items-center text-center">
              <FaInfoCircle className="text-primary text-5xl mb-4 animate-pulse" />
              <h2 className="text-2xl font-bold mb-2">
                Confirm Logout
              </h2>
              <p className="text-gray-300 mb-6">
                Are you sure you want to logout from your admin dashboard?
              </p>

              {isLoggingOut ? (
                <div className="flex items-center gap-2 text-primary font-semibold">
                  <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v4l5-5-5-5v4a10 10 0 100 20v-4l-5 5 5 5v-4a8 8 0 01-8-8z"
                    />
                  </svg>
                  Logging out...
                </div>
              ) : (
                <div className="flex w-full justify-evenly px-2">
                  <button
                    onClick={() => setShowLogoutModal(false)}
                    className="px-4 py-2 rounded-full bg-gray-600 hover:bg-gray-700 text-white shadow"
                  >
                    Close
                  </button>

                  <button
                    onClick={confirmLogout}
                    className="flex items-center gap-2 px-5 py-2 bg-primary hover-bg-primary text-white font-medium rounded-full shadow"
                  >
                    Yes <FaArrowRight />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard