
import { useEffect, useState } from 'react'

import { getLocations } from '../../services/api'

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
    return <p role="status">Učitavanje svijeta...</p>
  }

  if (error) {
    return <p className="world-error" role="alert">{error}</p>
  }

  return (
    <section className="world-section">
      <h2>Istraži Svijet znanja</h2>
      <p>Izaberi mjesto na kojem želiš da učiš.</p>

      <div className="world-grid">
        {locations.map((location) => (
          <button
            key={location.id}
            className="world-card"
            onClick={() => onSelectLocation(location)}
          >
            {location.image_url && (
              <img
                src={location.image_url}
                alt={location.name}
                loading="lazy"
              />
            )}

            <h3>{location.name}</h3>
            <p>{location.description}</p>

            <span>Broj misija: {location.mission_count}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
