import { useEffect, useState } from 'react'

import GameIcon from '../ui/GameIcon'

import { getLocations } from '../../services/api'
import { BUILDINGS, getBuildingLevel } from '../../constants/buildings'

import lynx from '../../assets/characters/lynx.webp'

export default function WorldMap({ onSelectLocation }) {
  const [locations, setLocations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    getLocations()
      .then((data) => {
        if (active) {
          setLocations(data.locations)
        }
      })
      .catch(() => {
        if (active) {
          setError('Učitavanje svijeta nije uspjelo.')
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
    return (
      <p className="world-status" role="status">
        Učitavanje svijeta...
      </p>
    )
  }

  if (error) {
    return (
      <p className="world-error" role="alert">
        {error}
      </p>
    )
  }

  return (
    <section className="world-section">
      <header className="world-heading">
        <GameIcon name="map" size="xlarge" />

        <h2>Izaberi svoju avanturu!</h2>

        <p>Svaka nova avantura donosi ti nova znanja.</p>
      </header>

      <div className="world-guide">
        <img src={lynx} alt="Ris vodič" />

        <div className="world-guide__message">
          <strong>Gdje ćemo danas učiti?</strong>

          <p>
            Istraži pijacu, otkrij tajne biblioteke ili upoznaj čudesni svijet
            prirode.
          </p>
        </div>
      </div>

      <div className="world-grid">
        {locations.map((location) => {
          const building = BUILDINGS.find(
            (item) => item.locationName === location.name,
          )

          const preview = building
            ? getBuildingLevel(building, building.maxLevel)
            : null

          const image = preview?.image || location.image_url

          return (
            <button
              key={location.id}
              type="button"
              className={`world-card location-card location-card--${
                building?.id || 'default'
              }`}
              onClick={() => onSelectLocation(location)}
            >
              {image && (
                <div className="location-card__image">
                  <img src={image} alt="" loading="lazy" draggable="false" />
                </div>
              )}

              <div className="location-card__body">
                <div className="location-card__subject">
                  <GameIcon name={building?.icon || 'book'} size="small" />

                  {building?.subject || 'Nova znanja'}
                </div>

                <h3>{location.name}</h3>

                <p>{location.description}</p>

                <span className="location-card__missions">
                  <GameIcon name="book" size="small" />
                  Broj misija: {location.mission_count}
                </span>

                <span className="location-card__action">
                  Istraži
                  <span aria-hidden="true">→</span>
                </span>
              </div>
            </button>
          )
        })}
      </div>

      {!locations.length && (
        <p className="world-status">Trenutno nema dostupnih lokacija.</p>
      )}
    </section>
  )
}
