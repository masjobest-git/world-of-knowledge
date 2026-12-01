import { useEffect, useRef, useState } from 'react'

import GameLayout from '../layout/GameLayout'
import GameNavigation from '../layout/GameNavigation'
import GamePanel from '../ui/GamePanel'
import GameIcon from '../ui/GameIcon'
import PlayerBar from './PlayerBar'
import RewardsPanel from './RewardsPanel'
import { getPlayerRewards } from '../../services/api'
import { getGuestRewards } from '../../utils/rewards'
import AdventurePanel from './AdventurePanel'
import CityMap from '../city/CityMap'
import BuildingPanel from '../city/BuildingPanel'
import MarketScene from '../scenes/MarketScene'

import lynx from '../../assets/characters/lynx.webp'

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
  const [selectedBuilding, setSelectedBuilding] = useState(null)
  const [isMoving, setIsMoving] = useState(false)
  const [activeScene, setActiveScene] = useState('city')
  const [marketVisited, setMarketVisited] = useState(false)
  const [rewards, setRewards] = useState(() =>
    isGuest ? getGuestRewards(0) : null,
  )
  const [rewardStatus, setRewardStatus] = useState(
    isGuest ? 'ready' : 'loading',
  )
  const [rewardRevision, setRewardRevision] = useState(0)
  const playerId = user?.id

  useEffect(() => {
    if (isGuest || !playerId) return
    let active = true

    getPlayerRewards()
      .then((summary) => {
        if (active) {
          setRewards(summary)
          setRewardStatus('ready')
        }
      })
      .catch(() => {
        if (active) setRewardStatus('error')
      })

    return () => {
      active = false
    }
  }, [isGuest, playerId, rewardRevision])

  function refreshRewards() {
    if (isGuest) return
    setRewardStatus('loading')
    setRewardRevision((previous) => previous + 1)
  }

  function handleProgressChange(completedCount) {
    if (isGuest) {
      setRewards(getGuestRewards(completedCount))
    } else {
      refreshRewards()
    }
  }

  const cityMapRef = useRef(null)

  const building = BUILDINGS.find((item) => item.id === selectedBuilding)

  function returnToCity() {
    setActiveScene('city')
    setSelectedBuilding(null)
  }

  function handleNavigate(page) {
    if (page === 'home') {
      onHome()
      return
    }

    if (page === 'world') {
      returnToCity()
    }

    if (page === 'achievements' && !isMoving) {
      setSelectedBuilding(null)
      setActiveScene('achievements')
      refreshRewards()
    }
  }

  function handleSelectBuilding(buildingId) {
    setSelectedBuilding(buildingId)

    if (buildingId === 'market') {
      setMarketVisited(true)
      setActiveScene('market')
      setSelectedBuilding(null)
    }
  }

  function handleExplore() {
    setActiveScene('city')
    cityMapRef.current?.moveToBuilding('market')
  }

  return (
    <GameLayout className="dashboard-layout">
      <GameNavigation
        activePage={activeScene === 'achievements' ? 'achievements' : 'world'}
        availablePages={
          isMoving ? ['home', 'world'] : ['home', 'world', 'achievements']
        }
        onNavigate={handleNavigate}
      />

      <PlayerBar
        user={user}
        isGuest={isGuest}
        onLogout={onLogout}
        onRegister={onRegister}
        loggingOut={loggingOut}
        stars={rewards?.stars ?? '—'}
        coins={rewards?.coins ?? '—'}
        level={rewards?.level ?? '—'}
      />

      {error && (
        <p className="dashboard-error" role="alert">
          {error}
        </p>
      )}

      <div className="dashboard-main">
        <div className="dashboard-world">
          <div hidden={activeScene !== 'city'}>
            <CityMap
              ref={cityMapRef}
              buildingLevels={INITIAL_BUILDING_LEVELS}
              selectedBuilding={selectedBuilding}
              onSelectBuilding={handleSelectBuilding}
              onMovementChange={setIsMoving}
            />
          </div>

          {marketVisited && (
            <div hidden={activeScene !== 'market'}>
              <MarketScene
                onBack={returnToCity}
                onProgressChange={handleProgressChange}
              />
            </div>
          )}

          {activeScene === 'achievements' && (
            <RewardsPanel
              rewards={rewards}
              status={rewardStatus}
              isGuest={isGuest}
              onRetry={refreshRewards}
            />
          )}
        </div>

        {activeScene === 'market' ? (
          <aside className="adventure-panel">
            <GamePanel title="Tvoja avantura">
              <div className="adventure-guide">
                <img src={lynx} alt="Balkanski ris" />

                <div className="adventure-guide__message">
                  <h3>Dobro došli na Pijacu!</h3>

                  <p>Pronađi trgovca i pomozi mu da pripremi porudžbinu.</p>
                </div>
              </div>

              <div className="adventure-building">
                <GameIcon name="hammer" size="large" />

                <div>
                  <h3>Znanje gradi grad</h3>
                  <p>Rješavanjem zadataka otkrivaš nove mogućnosti.</p>
                </div>
              </div>
            </GamePanel>
          </aside>
        ) : building && !isMoving ? (
          <BuildingPanel
            key={building.id}
            building={building}
            level={INITIAL_BUILDING_LEVELS[building.id]}
            onClose={() => setSelectedBuilding(null)}
          />
        ) : (
          <AdventurePanel
            isGuest={isGuest}
            isMoving={isMoving}
            onExplore={handleExplore}
          />
        )}
      </div>

      <footer className="dashboard-footer">
        Svako novo znanje gradi tvoj svijet.
      </footer>
    </GameLayout>
  )
}
