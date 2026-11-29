import { useEffect, useState } from 'react'

import WorldMap from './WorldMap'
import MissionList from './MissionList'
import QuestionList from './QuestionList'
import GameButton from '../ui/GameButton'

import { getLocations } from '../../services/api'

import './GameWorld.css'

export default function GameWorld({ initialLocationName = null }) {
  const [selectedLocation, setSelectedLocation] = useState(null)
  const [selectedMission, setSelectedMission] = useState(null)
  const [loading, setLoading] = useState(Boolean(initialLocationName))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!initialLocationName) {
      return
    }

    let active = true

    getLocations()
      .then((data) => {
        if (!active) {
          return
        }

        const location = data.locations.find(
          (item) => item.name === initialLocationName,
        )

        if (location) {
          setSelectedLocation(location)
        } else {
          setError('Tražena lokacija nije pronađena.')
        }
      })
      .catch(() => {
        if (active) {
          setError('Učitavanje lokacije nije uspjelo.')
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
  }, [initialLocationName])

  if (loading) {
    return (
      <p className="world-status" role="status">
        Pripremamo tvoju avanturu...
      </p>
    )
  }

  if (error) {
    return (
      <section className="world-section">
        <p className="world-error" role="alert">
          {error}
        </p>

        <GameButton variant="secondary" onClick={() => setError('')}>
          Prikaži sve lokacije
        </GameButton>
      </section>
    )
  }

  if (selectedMission) {
    return (
      <QuestionList
        key={selectedMission.id}
        mission={selectedMission}
        onBack={() => setSelectedMission(null)}
      />
    )
  }

  if (selectedLocation) {
    return (
      <MissionList
        key={selectedLocation.id}
        location={selectedLocation}
        onSelectMission={setSelectedMission}
        onBack={() => setSelectedLocation(null)}
      />
    )
  }

  return <WorldMap onSelectLocation={setSelectedLocation} />
}
