import AvatarProvider from '../avatars/AvatarProvider'
import { useEffect, useRef, useState } from 'react'

import GameLayout from '../layout/GameLayout'
import GameNavigation from '../layout/GameNavigation'
import GamePanel from '../ui/GamePanel'
import GameIcon from '../ui/GameIcon'
import PlayerBar from './PlayerBar'
import RewardsPanel from './RewardsPanel'
import { getPlayerRewards, upgradeBuilding } from '../../services/api'
import {
  upgradeGuestBuilding,
  getUpgradeStatus,
} from '../../utils/buildingUpgrades'
import { getGuestRewards } from '../../utils/rewards'
import AdventurePanel from './AdventurePanel'
import CityMap from '../city/CityMap'
import BuildingPanel from '../city/BuildingPanel'
import MarketScene from '../scenes/MarketScene'

import GardenScene from '../scenes/GardenScene'

import { useAvatarSelection } from '../avatars/AvatarContext'

import { BUILDINGS, INITIAL_BUILDING_LEVELS } from '../../constants/buildings'

import './GameDashboard.css'

function GameDashboardContent({
  user,
  isGuest,
  onHome,
  onLogout,
  onRegister,
  loggingOut,
  error,
}) {
  const { companionImage: lynx, companionLabel } = useAvatarSelection()

  const [selectedBuilding, setSelectedBuilding] = useState(null)
  const [isMoving, setIsMoving] = useState(false)
  const [activeScene, setActiveScene] = useState('city')
  const [marketVisited, setMarketVisited] = useState(false)
  const [libraryVisited, setLibraryVisited] = useState(false)
  const [gardenVisited, setGardenVisited] = useState(false)
  const [rewards, setRewards] = useState(() =>
    isGuest ? getGuestRewards(0) : null,
  )
  const [rewardStatus, setRewardStatus] = useState(
    isGuest ? 'ready' : 'loading',
  )
  const [rewardRevision, setRewardRevision] = useState(0)
  const [upgrading, setUpgrading] = useState(false)
  const [upgradeError, setUpgradeError] = useState('')
  const upgradePending = useRef(false)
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

  function handleProgressChange(completedCount, area) {
    if (isGuest) {
      setRewards((previous) => getGuestRewards(completedCount, previous, area))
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

  async function handleUpgrade(buildingId, targetLevel) {
    if (
      upgradePending.current ||
      rewardStatus !== 'ready' ||
      !rewards ||
      getUpgradeStatus(rewards, buildingId, targetLevel) !== 'ready'
    )
      return
    setUpgradeError('')
    if (isGuest) {
      setRewards((previous) =>
        upgradeGuestBuilding(previous, buildingId, targetLevel),
      )
      return
    }
    upgradePending.current = true
    setUpgrading(true)
    try {
      setRewards(await upgradeBuilding(buildingId, targetLevel))
    } catch {
      setUpgradeError('Nadogradnja nije potvrđena. Provjeravamo stanje grada.')
      refreshRewards()
    } finally {
      upgradePending.current = false
      setUpgrading(false)
    }
  }

  function handleNavigate(page) {
    if (upgradePending.current) return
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
    if (upgradePending.current) return
    setUpgradeError('')
    setSelectedBuilding(buildingId)
  }

  function handleEnterBuilding(buildingId) {
    if (upgradePending.current) return
    if (buildingId === 'market') {
      setMarketVisited(true)
      setActiveScene('market')
      setSelectedBuilding(null)
    } else if (buildingId === 'library') {
      setLibraryVisited(true)
      setActiveScene('library')
      setSelectedBuilding(null)
    } else if (buildingId === 'garden') {
      setGardenVisited(true)
      setActiveScene('garden')
      setSelectedBuilding(null)
    }
  }

  function handleExplore() {
    if (upgradePending.current) return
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
              buildingLevels={
                rewards?.buildingLevels ?? INITIAL_BUILDING_LEVELS
              }
              selectedBuilding={selectedBuilding}
              onSelectBuilding={handleSelectBuilding}
              onMovementChange={setIsMoving}
              interactionDisabled={upgrading}
            />
          </div>

          {marketVisited && (
            <div hidden={activeScene !== 'market'}>
              <MarketScene
                onBack={() => {
                  returnToCity()
                  setSelectedBuilding('market')
                }}
                onProgressChange={handleProgressChange}
              />
            </div>
          )}

          {libraryVisited && (
            <div hidden={activeScene !== 'library'}>
              <MarketScene
                area="library"
                onBack={() => {
                  returnToCity()
                  setSelectedBuilding('library')
                }}
                onProgressChange={handleProgressChange}
              />
            </div>
          )}

          {gardenVisited && (
            <div hidden={activeScene !== 'garden'}>
              <GardenScene
                isGuest={isGuest}
                onBack={() => {
                  returnToCity()
                  setSelectedBuilding('garden')
                }}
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

        {activeScene === 'market' ||
        activeScene === 'library' ||
        activeScene === 'garden' ? (
          <aside className="adventure-panel">
            <GamePanel title="Tvoja avantura">
              <div className="adventure-guide">
                <img src={lynx} alt={companionLabel} />

                <div className="adventure-guide__message">
                  <h3>
                    {activeScene === 'garden'
                      ? 'Dobro došli u Baštu!'
                      : activeScene === 'library'
                        ? 'Dobro došli u Biblioteku!'
                        : 'Dobro došli na Pijacu!'}
                  </h3>

                  <p>
                    {activeScene === 'garden'
                      ? 'Posjeti staklenik i uzgoji svoju biljku.'
                      : activeScene === 'library'
                        ? 'Klikni na kutak, poslušaj engleske riječi i otkrij znanje.'
                        : 'Pronađi trgovca i pomozi mu da pripremi porudžbinu.'}
                  </p>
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
            level={rewards?.buildingLevels[building.id] ?? 0}
            rewards={rewards}
            rewardStatus={rewardStatus}
            upgrading={upgrading}
            upgradeError={upgradeError}
            onUpgrade={handleUpgrade}
            onRetry={refreshRewards}
            onEnter={
              ['market', 'library', 'garden'].includes(building.id)
                ? handleEnterBuilding
                : undefined
            }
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

export default function GameDashboard(props) {
  const accountKey = props.isGuest
    ? 'guest'
    : `user-${props.user?.id ?? props.user?.username ?? 'unknown'}`
  return (
    <AvatarProvider key={accountKey} isGuest={props.isGuest}>
      <GameDashboardContent {...props} />
    </AvatarProvider>
  )
}
