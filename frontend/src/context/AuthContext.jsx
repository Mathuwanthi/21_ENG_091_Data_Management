import axios from 'axios'
import React, { createContext, useEffect, useState } from 'react'
import API_BASE_URL from '../config'

export const AuthContext = createContext()

const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    const login = (user) => {
        setUser(user)
    }

    const logout = () => {
        setUser(null)
        localStorage.removeItem("token")
    }

    useEffect(() => {
        const verifyUser = async () => {
            try {
                const token = localStorage.getItem('token')
                if (token) {
                    const response = await axios.get(`${API_BASE_URL}/api/auth/verify`, {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    });
                    if (response.data.success) {
                        setUser(response.data.user)
                    }
                } else {
                    setUser(null)
                }
            } catch (error) {
                if (error.response && !error.response.data.error) {
                    setUser(null)
                    setLoading(false)
                }
            } finally {
                setLoading(false)
            }
        }
        verifyUser()
    }, [])

    return (
        <AuthContext.Provider value={{ user, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    )
}

export default AuthProvider