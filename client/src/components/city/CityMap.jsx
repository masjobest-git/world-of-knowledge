import { useImperativeHandle, useState } from 'react'

import BuildingPlot from './BuildingPlot'
import PlayerCharacter from '../characters/PlayerCharacter'
import Companion from '../characters/Companion'

import useMovement from '../../hooks/useMovement'

import { BUILDINGS, INITIAL_BUILDING_LEVELS } from '../../constants/buildings'

import { BUILDING_ENTRANCES } from '../../constants/cityPaths.js'

import terrain from '../../assets/world/terrain/city-terrain.webp'

import './CityMap.css'

export default function CityMap({
  ref,
  buildingLevels = INITIAL_BUILDING_LEVELS,
  selectedBuilding,
  onSelectBuilding,
  onPrepareBuilding,
  onMovementChange,
  interactionDisabled = false,
}) {
  const [destinationName, setDestinationName] = useState('')

  const { position, companionPosition, isMoving, direction, moveTo } =
    useMovement()

  function handleSelectBuilding(buildingId) {
    if (isMoving || interactionDisabled) {
      return
    }

    const entrance = BUILDING_ENTRANCES[buildingId]

    const building = BUILDINGS.find((item) => item.id === buildingId)

    if (!entrance || !building) {
      return
    }

    setDestinationName(building.name)
    onSelectBuilding(null)
    onPrepareBuilding?.(buildingId)
    onMovementChange?.(true)

    const started = moveTo(entrance, () => {
      setDestinationName('')
      onMovementChange?.(false)
      onSelectBuilding(buildingId)
    })

    if (!started) {
      setDestinationName('')
      onMovementChange?.(false)
    }
  }

  useImperativeHandle(ref, () => ({
    moveToBuilding: handleSelectBuilding,
  }))

  return (
    <section className="city-map" aria-label="Interaktivna mapa grada">
      <header className="city-map__header">
        <h1>Moj svijet znanja</h1>

        <p>Istražuj, uči i izgradi svoj grad</p>
      </header>

      <div className="city-map__viewport">
        <div className="city-map__scene">
          <img
            className="city-map__terrain"
            src={terrain}
            width="1672"
            height="941"
            alt="Čarobna dolina Svijeta znanja"
            draggable="false"
            fetchPriority="high"
          />

          {BUILDINGS.map((building) => (
            <BuildingPlot
              key={building.id}
              building={building}
              level={buildingLevels[building.id] ?? 0}
              selected={selectedBuilding === building.id}
              onSelect={handleSelectBuilding}
            />
          ))}

          <Companion
            position={companionPosition}
            direction={direction}
            isMoving={isMoving}
          />

          <PlayerCharacter
            position={position}
            direction={direction}
            isMoving={isMoving}
          />
        </div>
      </div>

      <footer className="city-map__footer" role="status">
        {isMoving
          ? `Putujemo prema lokaciji: ${destinationName}...`
          : 'Izaberi građevinu i započni svoju avanturu.'}
      </footer>
    </section>
  )
}
