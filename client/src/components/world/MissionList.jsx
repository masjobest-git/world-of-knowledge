
import { useEffect, useState } from 'react'

import { getMissions } from '../../services/api'

export default function MissionList({ location, onSelectMission, onBack }) {
  const [missions, setMissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    getMissions(location.id)
      .then((data) => {
        if (active) {
          setMissions(data.missions)
        }
      })
      .catch(() => {
        if (active) {
          setError('Učitavanje misija nije uspjelo.')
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
  }, [location.id])

  return (
    <section className="world-section">
      <button className="world-back" onClick={onBack}>
        ← Nazad na mapu
      </button>

      <h2>{location.name}</h2>
      <p>Izaberi svoju sljedeću avanturu.</p>

      {loading && <p role="status">Učitavanje misija...</p>}

      {error && (
        <p className="world-error" role="alert">{error}</p>
      )}

      <div className="world-grid">
        {missions.map((mission) => (
          <button
            key={mission.id}
            className="world-card"
            onClick={() => onSelectMission(mission)}
          >
            <span>Misija {mission.position}</span>
            <h3>{mission.title}</h3>
            <p>{mission.description}</p>
            <span>Poeni za prolaz: {mission.passing_score}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
