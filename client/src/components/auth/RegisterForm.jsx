
import { useState } from 'react'

import { useAuth } from '../../context/AuthContext'
import './Auth.css'

export default function RegisterForm({ onLogin }) {
  const { register } = useAuth()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    setErrors({})
    setError('')

    if (password !== confirmPassword) {
      setErrors({
        confirm_password: 'Passwords do not match.',
      })

      return
    }

    setLoading(true)

    try {
      await register({
        username,
        password,
        confirm_password: confirmPassword,
      })

      setSuccess(true)
    } catch (error) {
      if (Object.keys(error.errors || {}).length) {
        setErrors(error.errors)
      } else {
        setError(error.message)
      }
    } finally {
      setLoading(false)
    }
  }

  function renderError(field) {
    if (!errors[field]) {
      return null
    }

    return (
      <p className="auth-error" role="alert">
        {[errors[field]].flat().join(' ')}
      </p>
    )
  }

  if (success) {
    return (
      <section className="auth-card">
        <h2>Adventure awaits!</h2>

        <p className="auth-success" role="status">
          Your account has been created successfully.
        </p>

        <button onClick={onLogin}>
          Continue to Login
        </button>
      </section>
    )
  }

  return (
    <section className="auth-card">
      <h2>Create your account</h2>
      <p>Begin your journey in the World of Knowledge.</p>

      <form className="auth-form" onSubmit={handleSubmit}>
        {error && (
          <p className="auth-error" role="alert">{error}</p>
        )}

        <label htmlFor="register-username">Username</label>

        <input
          id="register-username"
          type="text"
          autoComplete="username"
          maxLength={150}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
        />

        {renderError('username')}

        <label htmlFor="register-password">Password</label>

        <input
          id="register-password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />

        {renderError('password')}

        <label htmlFor="confirm-password">Confirm Password</label>

        <input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          required
        />

        {renderError('confirm_password')}

        <button type="submit" disabled={loading}>
          {loading ? 'Creating account...' : 'Create Account'}
        </button>
      </form>

      <button
        className="auth-link"
        onClick={onLogin}
        disabled={loading}
      >
        Already have an account? Log In
      </button>
    </section>
  )
}
