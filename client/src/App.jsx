
import { useState } from 'react'

import { useAuth } from './context/AuthContext'
import LoginForm from './components/auth/LoginForm'
import RegisterForm from './components/auth/RegisterForm'
import PlayerProfile from './components/player/PlayerProfile'
import GameWorld from './components/world/GameWorld'
import './App.css'

export default function App() {
  const {
    user,
    loading,
    isAuthenticated,
    isGuest,
    authError,
    logout,
    exitGuestMode,
  } = useAuth()

  const [activeForm, setActiveForm] = useState('login')
  const [error, setError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setError('')
    setLoggingOut(true)

    try {
      await logout()
      setActiveForm('login')
    } catch (error) {
      setError(error.message)
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <main className="app">
      <header className="app-header">
        <h1>World of Knowledge</h1>
        <p>Learn. Explore. Discover.</p>
      </header>

      {loading ? (
        <p role="status">Loading your adventure...</p>
      ) : authError ? (
        <section className="welcome-card">
          <p className="app-error" role="alert">{authError}</p>

          <button onClick={() => window.location.reload()}>
            Try Again
          </button>
        </section>
      ) : isAuthenticated ? (
        <section className="welcome-card">
          <h2>Welcome, {user.username}!</h2>
          <p>Your adventure begins here.</p>

          <PlayerProfile />

          {error && (
            <p className="app-error" role="alert">{error}</p>
          )}

          <button onClick={handleLogout} disabled={loggingOut}>
            {loggingOut ? 'Logging out...' : 'Log Out'}
          </button>
        </section>
      ) : isGuest ? (
        <section className="welcome-card">
          <h2>Welcome, Explorer!</h2>
          <p>You are exploring the World of Knowledge as a guest.</p>
          <p>Create an account to save your progress.</p>

          <button
            onClick={() => {
              exitGuestMode()
              setActiveForm('register')
            }}
          >
            Create Account
          </button>

          <button
            className="secondary-button"
            onClick={() => {
              exitGuestMode()
              setActiveForm('login')
            }}
          >
            Back to Login
          </button>
        </section>
      ) : activeForm === 'register' ? (
        <RegisterForm onLogin={() => setActiveForm('login')} />
      ) : (
        <LoginForm onRegister={() => setActiveForm('register')} />
      )}

      {!loading && !authError && (isAuthenticated || isGuest) && (
        <GameWorld />
      )}
    </main>
  )
}
