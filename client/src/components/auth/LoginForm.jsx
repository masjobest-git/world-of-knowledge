import { useState } from 'react'

import { useAuth } from '../../context/AuthContext'
import GamePanel from '../ui/GamePanel'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'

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
    <GamePanel title="Prijava" className="auth-card">
      <div className="auth-heading">
        <GameIcon name="book" size="xlarge" />

        <h2>Dobro došli u Svijet znanja!</h2>

        <p>Igrači nastavljaju avanturu, a roditelji ulaze u svoj portal.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <div className="auth-field">
          <label htmlFor="login-username">Korisničko ime</label>

          <input
            id="login-username"
            type="text"
            autoComplete="username"
            placeholder="Unesi korisničko ime"
            maxLength={150}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
            disabled={loading}
          />
        </div>

        <div className="auth-field">
          <label htmlFor="login-password">Lozinka</label>

          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="Unesi lozinku"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            disabled={loading}
          />
        </div>

        <GameButton
          type="submit"
          variant="success"
          disabled={loading}
          className="auth-submit"
        >
          {loading ? 'Prijavljivanje...' : 'Prijavi se'}
          {!loading && <span aria-hidden="true">→</span>}
        </GameButton>
      </form>

      <div className="auth-divider">
        <span>ili</span>
      </div>

      <div className="auth-actions">
        <GameButton variant="gold" onClick={onRegister} disabled={loading}>
          Kreiraj svoj nalog
        </GameButton>

        <GameButton
          variant="secondary"
          onClick={continueAsGuest}
          disabled={loading}
        >
          Istraži kao gost
        </GameButton>
      </div>

      <p className="auth-note">
        Tvoj grad i osvojene nagrade čuvaju se kada igraš sa svojim nalogom.
      </p>
    </GamePanel>
  )
}
