import { useEffect, useState } from 'react'

import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'

import { getMissions } from '../../services/api'
import { BUILDINGS, getBuildingLevel } from '../../constants/buildings'

export default function MissionList({ location, onSelectMission, onBack }) {
  const [missions, setMissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const building = BUILDINGS.find((item) => item.locationName === location.name)

  const preview = building
    ? getBuildingLevel(building, building.maxLevel)
    : null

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
      <div className="world-toolbar">
        <GameButton variant="secondary" size="small" onClick={onBack}>
          ← Sve lokacije
        </GameButton>
      </div>

      <header className="mission-banner">
        {preview && <img src={preview.image} alt={preview.name} />}

        <div className="mission-banner__content">
          <span className="mission-banner__subject">
            <GameIcon name={building?.icon || 'book'} size="small" />

            {building?.subject || 'Edukativne avanture'}
          </span>

          <h2>{location.name}</h2>

          <p>{location.description}</p>
        </div>
      </header>

      <div className="world-heading">
        <h2>Tvoje misije</h2>

        <p>Izaberi avanturu i pokaži šta znaš!</p>
      </div>

      {loading && (
        <p className="world-status" role="status">
          Učitavanje misija...
        </p>
      )}

      {error && (
        <p className="world-error" role="alert">
          {error}
        </p>
      )}

      <div className="mission-grid">
        {missions.map((mission) => (
          <article key={mission.id} className="mission-card">
            <div className="mission-card__header">
              <span className="mission-card__number">{mission.position}</span>

              <GameIcon name={building?.icon || 'book'} size="large" />
            </div>

            <span className="mission-card__subtitle">
              Misija {mission.position}
            </span>

            <h3>{mission.title}</h3>

            <p>{mission.description}</p>

            <div className="mission-card__target">
              <GameIcon name="star" size="small" />

              <span>Za uspjeh: {mission.passing_score} poena</span>
            </div>

            <GameButton
              variant="success"
              onClick={() => onSelectMission(mission)}
            >
              Započni misiju
              <span aria-hidden="true">→</span>
            </GameButton>
          </article>
        ))}
      </div>

      {!loading && !error && !missions.length && (
        <p className="world-status">Trenutno nema dostupnih misija.</p>
      )}
    </section>
  )
}
