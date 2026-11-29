import { useEffect, useState } from 'react'

import { getPlayerProfile } from '../../services/api'
import './PlayerProfile.css'

export default function PlayerProfile() {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    getPlayerProfile()
      .then((data) => {
        if (active) {
          setProfile(data)
        }
      })
      .catch((error) => {
        if (active) {
          setError(error.message)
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

  if (loading) {
    return <p role="status">Loading your profile...</p>
  }

  if (error) {
    return (
      <p className="profile-error" role="alert">
        {error}
      </p>
    )
  }

  if (!profile) {
    return null
  }

  const memberSince = new Date(profile.created_at).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <section className="player-profile">
      <div className="player-avatar">
        {profile.username.charAt(0).toUpperCase()}
      </div>

      <h3>{profile.username}</h3>

      <span className="player-label">Explorer</span>

      <dl className="player-details">
        <div>
          <dt>Username</dt>
          <dd>{profile.username}</dd>
        </div>

        <div>
          <dt>Member since</dt>
          <dd>{memberSince}</dd>
        </div>

        <div>
          <dt>Account type</dt>
          <dd>Registered Player</dd>
        </div>
      </dl>
    </section>
  )
}
