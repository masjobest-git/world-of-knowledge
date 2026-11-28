
import { useState } from 'react'

import { useAuth } from '../../context/AuthContext'
import './Auth.css'

export default function LoginForm({ onRegister }) {
  const { login, continueAsGuest } = useAuth()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    setError('')
    setLoading(true)

    try {
      await login({ username, password })
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="auth-card">
      <h2>Welcome back!</h2>
      <p>Log in to continue your adventure.</p>

      <form className="auth-form" onSubmit={handleSubmit}>
        {error && (
          <p className="auth-error" role="alert">{error}</p>
        )}

        <label htmlFor="login-username">Username</label>

        <input
          id="login-username"
          type="text"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
        />

        <label htmlFor="login-password">Password</label>

        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Log In'}
        </button>
      </form>

      <button
        className="auth-link"
        onClick={onRegister}
        disabled={loading}
      >
        Create an account
      </button>

      <button
        className="auth-secondary"
        onClick={continueAsGuest}
        disabled={loading}
      >
        Continue as Guest
      </button>
    </section>
  )
}
