import { useState } from 'react'

import GameLayout from '../layout/GameLayout'
import GameNavigation from '../layout/GameNavigation'
import GamePanel from '../ui/GamePanel'
import PlayerBar from './PlayerBar'
import AdventurePanel from './AdventurePanel'
import GameWorld from '../world/GameWorld'
import CityMap from '../city/CityMap'
import BuildingPanel from '../city/BuildingPanel'

import { BUILDINGS, INITIAL_BUILDING_LEVELS } from '../../constants/buildings'

import './GameDashboard.css'

export default function GameDashboard({
  user,
  isGuest,
  onHome,
  onLogout,
  onRegister,
  loggingOut,
  error,
}) {
  const [activePage, setActivePage] = useState('world')
  const [selectedBuilding, setSelectedBuilding] = useState(null)
  const [missionLocation, setMissionLocation] = useState(null)
  const [missionViewKey, setMissionViewKey] = useState(0)

  const building = BUILDINGS.find((item) => item.id === selectedBuilding)

  function handleNavigate(page) {
    if (page === 'home') {
      onHome()
      return
    }

    setActivePage(page)
    setSelectedBuilding(null)
    setMissionLocation(null)

    if (page === 'missions') {
      setMissionViewKey((previous) => previous + 1)
    }
  }

  function handleSelectBuilding(buildingId) {
    setSelectedBuilding(buildingId)
  }

  function handleStartMission(locationName) {
    setMissionLocation(locationName)
    setMissionViewKey((previous) => previous + 1)
    setActivePage('missions')
    setSelectedBuilding(null)
  }

  function handleExploreMissions() {
    handleStartMission(null)
  }

  return (
    <GameLayout className="dashboard-layout">
      <GameNavigation
        activePage={activePage}
        availablePages={['home', 'world', 'missions']}
        onNavigate={handleNavigate}
      />

      <PlayerBar
        user={user}
        isGuest={isGuest}
        onLogout={onLogout}
        onRegister={onRegister}
        loggingOut={loggingOut}
        stars={0}
        coins={0}
        level={1}
      />

      {error && (
        <p className="dashboard-error" role="alert">
          {error}
        </p>
      )}

      <div className="dashboard-main">
        <div className="dashboard-world">
          {activePage === 'world' ? (
            <CityMap
              buildingLevels={INITIAL_BUILDING_LEVELS}
              selectedBuilding={selectedBuilding}
              onSelectBuilding={handleSelectBuilding}
            />
          ) : (
            <GamePanel
              title="Edukativne avanture"
              className="dashboard-missions"
            >
              <GameWorld
                key={missionViewKey}
                initialLocationName={missionLocation}
              />
            </GamePanel>
          )}
        </div>

        {activePage === 'world' && building ? (
          <BuildingPanel
            key={building.id}
            building={building}
            level={INITIAL_BUILDING_LEVELS[building.id]}
            onClose={() => setSelectedBuilding(null)}
            onStartMission={handleStartMission}
          />
        ) : (
          <AdventurePanel isGuest={isGuest} onExplore={handleExploreMissions} />
        )}
      </div>

      <footer className="dashboard-footer">
        Svako novo znanje gradi tvoj svijet.
      </footer>
    </GameLayout>
  )
}
