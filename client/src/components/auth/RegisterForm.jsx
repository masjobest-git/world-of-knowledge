import { useState } from 'react'

import { useAuth } from '../../context/AuthContext'
import GamePanel from '../ui/GamePanel'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'

import './Auth.css'
import './AccountRole.css'

export default function RegisterForm({ onLogin }) {
  const { register } = useAuth()

  const [role, setRole] = useState('player')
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
        confirm_password: 'Lozinke se ne podudaraju.',
      })

      return
    }

    setLoading(true)

    try {
      await register({
        username,
        password,
        confirm_password: confirmPassword,
        role,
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
      <GamePanel
        title={
          role === 'guardian'
            ? 'Roditeljski nalog je kreiran'
            : 'Dobro došao u Svijet znanja!'
        }
        className="auth-card auth-card--success"
      >
        <div className="auth-heading">
          <GameIcon name="trophy" size="xlarge" />

          <h2>Bravo!</h2>

          <p className="auth-success" role="status">
            Tvoj nalog je uspješno kreiran.
          </p>

          <p>
            {role === 'guardian'
              ? 'Prijavite se i povežite dječje naloge. Pristup napretku zahtijeva odobrenu vezu.'
              : 'Čarobna dolina i tvoje prve avanture već te čekaju!'}
          </p>
        </div>

        <GameButton variant="success" onClick={onLogin}>
          Nastavi na prijavu
        </GameButton>
      </GamePanel>
    )
  }

  return (
    <GamePanel title="Kreiraj nalog" className="auth-card">
      <div className="auth-heading">
        <GameIcon name="star" size="xlarge" />

        <h2>
          {role === 'guardian'
            ? 'Pratite učenje svoje djece'
            : 'Tvoj svijet počinje ovdje!'}
        </h2>

        <p>
          {role === 'guardian'
            ? 'Roditeljski portal je odvojen od igrice.'
            : 'Postani istraživač i izgradi svoj grad znanjem.'}
        </p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <fieldset className="auth-account-role" disabled={loading}>
          <legend>Vrsta naloga</legend>
          <label>
            <input
              type="radio"
              name="account-role"
              value="player"
              checked={role === 'player'}
              onChange={() => setRole('player')}
            />{' '}
            Igrač – ulaz u igricu
          </label>
          <label>
            <input
              type="radio"
              name="account-role"
              value="guardian"
              checked={role === 'guardian'}
              onChange={() => setRole('guardian')}
            />{' '}
            Roditelj ili staratelj – roditeljski portal
          </label>
          {renderError('role')}
        </fieldset>
        <div className="auth-field">
          <label htmlFor="register-username">Korisničko ime</label>

          <input
            id="register-username"
            type="text"
            autoComplete="username"
            placeholder={
              role === 'guardian'
                ? 'Izaberite korisničko ime'
                : 'Izaberi ime istraživača'
            }
            maxLength={150}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
            disabled={loading}
            aria-invalid={Boolean(errors.username)}
          />

          {renderError('username')}
        </div>

        <div className="auth-field">
          <label htmlFor="register-password">Lozinka</label>

          <input
            id="register-password"
            type="password"
            autoComplete="new-password"
            placeholder="Izaberi sigurnu lozinku"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            disabled={loading}
            aria-invalid={Boolean(errors.password)}
          />

          {renderError('password')}
        </div>

        <div className="auth-field">
          <label htmlFor="confirm-password">Potvrdi lozinku</label>

          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            placeholder="Ponovo unesi lozinku"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
            disabled={loading}
            aria-invalid={Boolean(errors.confirm_password)}
          />

          {renderError('confirm_password')}
        </div>

        <GameButton
          type="submit"
          variant="success"
          className="auth-submit"
          disabled={loading}
        >
          {loading ? 'Kreiranje naloga...' : 'Kreiraj nalog'}
        </GameButton>
      </form>

      <div className="auth-divider">
        <span>ili</span>
      </div>

      <div className="auth-actions">
        <GameButton variant="secondary" onClick={onLogin} disabled={loading}>
          Već imaš nalog? Prijavi se
        </GameButton>
      </div>

      <p className="auth-note">
        Nije potrebno da unosiš svoje pravo ime, adresu ili broj telefona.
      </p>
    </GamePanel>
  )
}
