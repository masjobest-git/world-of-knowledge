
import { useEffect, useState } from 'react'

import { AuthContext } from './AuthContext'
import {
  getCurrentUser,
  registerUser,
  loginUser,
  logoutUser,
} from '../services/api'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isGuest, setIsGuest] = useState(false)
  const [authError, setAuthError] = useState(null)

  useEffect(() => {
    let active = true

    getCurrentUser()
      .then((data) => {
        if (active) {
          setUser(data.authenticated ? data.user : null)
        }
      })
      .catch((error) => {
        if (active) {
          setAuthError(error.message)
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [])

  async function register(data) {
    return registerUser(data)
  }

  async function login(data) {
    const response = await loginUser(data)

    setUser(response.user)
    setIsGuest(false)
    setAuthError(null)

    return response
  }

  async function logout() {
    await logoutUser()

    setUser(null)
    setIsGuest(false)
    setAuthError(null)
  }

  function continueAsGuest() {
    if (!user) {
      setIsGuest(true)
    }
  }

  function exitGuestMode() {
    setIsGuest(false)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isGuest,
        authError,
        isAuthenticated: Boolean(user),
        register,
        login,
        logout,
        continueAsGuest,
        exitGuestMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
