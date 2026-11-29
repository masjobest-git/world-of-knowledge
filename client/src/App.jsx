import { useState } from 'react'

import { useAuth } from './context/AuthContext'
import LoginForm from './components/auth/LoginForm'
import RegisterForm from './components/auth/RegisterForm'
import AuthLayout from './components/auth/AuthLayout'
import HomePage from './components/home/HomePage'
import GameDashboard from './components/dashboard/GameDashboard'

import './App.css'

export default function App() {
  const {
    user,
    loading,
    isAuthenticated,
    isGuest,
    authError,
    logout,
    continueAsGuest,
    exitGuestMode,
  } = useAuth()

  const [activeForm, setActiveForm] = useState('login')
  const [error, setError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)
  const [showHome, setShowHome] = useState(true)

  async function handleLogout() {
    setError('')
    setLoggingOut(true)

    try {
      await logout()
      setActiveForm('login')
      setShowHome(true)
    } catch (error) {
      setError(error.message)
    } finally {
      setLoggingOut(false)
    }
  }

  function handlePlay() {
    setShowHome(false)
  }

  function handleGuestPlay() {
    continueAsGuest()
    setShowHome(false)
  }

  function handleHome() {
    setShowHome(true)
  }

  function handleRegister() {
    exitGuestMode()
    setActiveForm('register')
  }

  if (loading) {
    return (
      <main className="app">
        <p role="status">Pripremamo tvoju avanturu...</p>
      </main>
    )
  }

  if (authError) {
    return (
      <main className="app">
        <section className="welcome-card">
          <p className="app-error" role="alert">
            {authError}
          </p>

          <button onClick={() => window.location.reload()}>
            Pokušaj ponovo
          </button>
        </section>
      </main>
    )
  }

  if (showHome) {
    return (
      <HomePage
        onPlay={handlePlay}
        onGuest={handleGuestPlay}
        isAuthenticated={isAuthenticated}
        isGuest={isGuest}
      />
    )
  }

  if (!isAuthenticated && !isGuest) {
    return (
      <AuthLayout onBack={handleHome}>
        {activeForm === 'register' ? (
          <RegisterForm onLogin={() => setActiveForm('login')} />
        ) : (
          <LoginForm onRegister={() => setActiveForm('register')} />
        )}
      </AuthLayout>
    )
  }

  return (
    <GameDashboard
      user={user}
      isGuest={isGuest}
      onHome={handleHome}
      onLogout={handleLogout}
      onRegister={handleRegister}
      loggingOut={loggingOut}
      error={error}
    />
  )
}
