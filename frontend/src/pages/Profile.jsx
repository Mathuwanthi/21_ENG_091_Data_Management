import React, { useContext, useState, useEffect } from 'react'
import { AuthContext } from '../context/AuthContext'
import axios from 'axios'
import { FaEye, FaEyeSlash, FaUser, FaEnvelope, FaLock, FaCheckCircle } from 'react-icons/fa'
import API_BASE_URL from '../config'
import PageLayout from '../components/PageLayout'

const Profile = () => {
  const { user } = useContext(AuthContext)
  const [formData, setFormData] = useState({
    oldPassword: '',
    password: '',
    confirmPassword: ''
  })
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')

    const { oldPassword, password, confirmPassword } = formData

    if (password !== confirmPassword) {
      setError("New passwords do not match")
      return
    }

    try {
      const res = await axios.put(
        `${API_BASE_URL}/api/auth/change-password`,
        { oldPassword, newPassword: password },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        }
      )
      if (res.data.success) {
        setMessage('Password changed successfully')
        setFormData({ oldPassword: '', password: '', confirmPassword: '' })
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong')
    }
  }

  useEffect(() => {
    document.title = "Profile - Stock Master"
  }, [])

  return (
    <PageLayout
      title="Profile & Settings"
      description="Manage your account information and security settings"
    >
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Profile Info */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-gray-900 to-black p-6">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-16 h-16 rounded-full bg-white/10 backdrop-blur-sm border-2 border-white/20">
                <FaUser className="text-white text-2xl" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-white">Account Information</h3>
                <p className="text-gray-300 text-sm mt-1">Your profile details and account settings</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-4">
            {/* Name Field */}
            <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
              <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-white border border-gray-200">
                <FaUser className="text-gray-600 text-lg" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Full Name</p>
                <p className="text-base font-semibold text-gray-900">{user?.name || 'Not set'}</p>
              </div>
            </div>

            {/* Email Field */}
            <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
              <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-white border border-gray-200">
                <FaEnvelope className="text-gray-600 text-lg" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Email Address</p>
                <p className="text-base font-semibold text-gray-900">{user?.email || 'Not set'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Password Change Card */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-gray-900 to-black p-6">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-16 h-16 rounded-full bg-white/10 backdrop-blur-sm border-2 border-white/20">
                <FaLock className="text-white text-2xl" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-white">Security Settings</h3>
                <p className="text-gray-300 text-sm mt-1">Update your password to keep your account secure</p>
              </div>
            </div>
          </div>

          <div className="p-6">
            {/* Success Message */}
            {message && (
              <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-500 rounded-r-xl">
                <div className="flex items-center gap-3">
                  <FaCheckCircle className="text-green-500 text-xl flex-shrink-0" />
                  <p className="text-sm font-medium text-green-800">{message}</p>
                </div>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-r-xl">
                <div className="flex items-center gap-3">
                  <svg className="w-5 h-5 text-red-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <p className="text-sm font-medium text-red-800">{error}</p>
                </div>
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-5">
              {/* Current Password */}
              <div className="group">
                <label className="block text-sm font-semibold text-gray-800 mb-2.5">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
                      <FaLock className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
                    </div>
                    <span>Current Password</span>
                    <span className="text-red-500">*</span>
                  </div>
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? "text" : "password"}
                    name="oldPassword"
                    value={formData.oldPassword}
                    onChange={handleChange}
                    placeholder="Enter your current password"
                    className="w-full px-5 py-3.5 pr-12 rounded-xl border-2 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
                    required
                  />
                  <button
                    type="button"
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-black transition-colors"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  >
                    {showCurrentPassword ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div className="group">
                <label className="block text-sm font-semibold text-gray-800 mb-2.5">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
                      <FaLock className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
                    </div>
                    <span>New Password</span>
                    <span className="text-red-500">*</span>
                  </div>
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter your new password"
                    className="w-full px-5 py-3.5 pr-12 rounded-xl border-2 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
                    required
                  />
                  <button
                    type="button"
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-black transition-colors"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                  >
                    {showNewPassword ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div className="group">
                <label className="block text-sm font-semibold text-gray-800 mb-2.5">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 group-focus-within:bg-black transition-colors">
                      <FaLock className="text-gray-600 text-sm group-focus-within:text-white transition-colors" />
                    </div>
                    <span>Confirm New Password</span>
                    <span className="text-red-500">*</span>
                  </div>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Re-enter your new password"
                    className="w-full px-5 py-3.5 pr-12 rounded-xl border-2 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-black focus:ring-0 outline-none transition-all duration-300 hover:border-gray-300"
                    required
                  />
                  <button
                    type="button"
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-black transition-colors"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-4">
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-gray-900 to-black text-white py-4 px-6 rounded-xl font-semibold hover:from-black hover:to-gray-900 transition-all duration-300 shadow-lg hover:shadow-2xl hover:scale-[1.02] flex items-center justify-center gap-2"
                >
                  <FaLock />
                  <span>Update Password</span>
                </button>
                <p className="text-xs text-gray-500 text-center mt-4">
                  Make sure your password is strong and secure
                </p>
              </div>
            </form>
          </div>
        </div>

        <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-6 border border-gray-200">
          <h4 className="text-lg font-bold text-gray-900 mb-3">Password Security Tips</h4>
          <ul className="space-y-2 text-sm text-gray-700">
            <li className="flex items-start gap-2">
              <span className="text-green-600 mt-0.5">•</span>
              <span>Use at least 8 characters with a mix of letters, numbers, and symbols</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-600 mt-0.5">•</span>
              <span>Avoid using personal information or common words</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-600 mt-0.5">•</span>
              <span>Change your password regularly for better security</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-600 mt-0.5">•</span>
              <span>Never share your password with anyone</span>
            </li>
          </ul>
        </div>
      </div>
    </PageLayout>
  )
}

export default Profile