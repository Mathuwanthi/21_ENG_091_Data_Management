import React, { useContext, useEffect, useState } from "react"
import axios from "axios"
import { AuthContext } from "../context/AuthContext.jsx"
import { useNavigate } from "react-router"
import { FaEye, FaEyeSlash } from "react-icons/fa"
import API_BASE_URL from "../config"
import login_img from "../assets/login_img2.jpg"
import logo from "../assets/logo.jpg"

const Login = () => {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const { login } = useContext(AuthContext)
  const navigate = useNavigate()

  useEffect(() => {
    document.title = "Login - Stock Master"
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/login`, {
        email,
        password,
      })
      if (response.data.success) {
        setLoading(false)
        login(response.data.user)
        localStorage.setItem("token", response.data.token)
        navigate("/admin-dashboard/home")
      }
    } catch (error) {
      setLoading(false)
      setError(error.response?.data?.error || "Server Error!")
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden m-3 rounded-2xl">
        <img
          src={login_img}
          alt="Stock Master"
          className="absolute inset-0 w-full h-full object-cover"
        />

        <div className="absolute inset-0 bg-black/40"></div>

        <div className="absolute inset-0 opacity-10">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `radial-gradient(circle at 20px 20px, white 10px, transparent 0)`,
              backgroundSize: '80px 80px'
            }}
          ></div>
        </div>

        <div className="relative z-20 flex flex-col justify-between items-center p-8 lg:p-12 w-full">
          {/* Logo & Brand */}
          <div className="space-y-3">
            <div className="flex flex-col items-center gap-4">
              <img
                src={logo}
                alt="Stock Master Logo"
                className="h-20 lg:h-24 rounded-xl shadow-2xl object-cover border-2 border-white/30"
              />
              <div className="text-center">
                <h2 className="text-white text-4xl lg:text-5xl font-bold">
                  Stock Master
                </h2>
                <p className="text-white/90 text-sm lg:text-base">
                  Wholesale Distribution Management
                </p>
              </div>
            </div>
          </div>

          {/* Features Card */}
          <div className="space-y-6">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 lg:p-8 border border-white/20 shadow-2xl">
              <h3 className="text-white text-xl lg:text-2xl font-semibold mb-3">
                Manage Inventory Smarter
              </h3>
              <p className="text-white/80 text-sm lg:text-base leading-relaxed">
                Gain real-time insights, predict seasonal sales, and manage customers effectively with our comprehensive wholesale distribution platform.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-4 sm:p-6 lg:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden text-center mb-8">
            <div className="flex justify-center mb-4">
              <img
                src={logo}
                alt="Stock Master Logo"
                className="h-20 rounded-xl shadow-lg object-cover"
              />
            </div>
            <h1 className="text-3xl font-bold text-gray-900">
              Stock Master
            </h1>
            <p className="text-gray-600 text-sm mt-1">Wholesale Distribution</p>
          </div>

          {/* Login Card */}
          <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 lg:p-10">
            <div className="mb-8">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-2">
                Welcome Back
              </h2>
              <p className="text-gray-600 text-sm sm:text-base">
                Sign in to access your dashboard
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email Input */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 sm:py-3.5 rounded-xl border border-gray-300 text-gray-900 text-sm sm:text-base placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition"
                  placeholder="Enter your email"
                  required
                />
              </div>

              {/* Password Input */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 sm:py-3.5 rounded-xl border border-gray-300 text-gray-900 text-sm sm:text-base placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition pr-12"
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-purple-600 transition"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
                  </button>
                </div>
              </div>

              {/* Forgot Password */}
              <div className="flex justify-end">
                <a
                  href="#"
                  className="text-sm underline font-medium transition"
                >
                  Forgot password?
                </a>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                  {error}
                </div>
              )}

              {/* Login Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold py-3.5 sm:py-4 rounded-xl shadow-lg hover:shadow-xl hover:from-purple-700 hover:to-indigo-700 transform hover:scale-[1.02] transition duration-300 disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Logging in...
                  </span>
                ) : (
                  "Sign In"
                )}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-xs sm:text-sm text-gray-500">
                ©2025 - Stock Master
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login