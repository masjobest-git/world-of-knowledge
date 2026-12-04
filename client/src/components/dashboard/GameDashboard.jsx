import AvatarProvider from '../avatars/AvatarProvider'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import AudioControls from '../audio/AudioControls.jsx'
import DailyChallenges from '../daily/DailyChallenges.jsx'
import ChildFamilyDialog from '../parent/ChildFamilyDialog.jsx'
import {
  recordGuestDaily,
  withGuestDaily,
} from '../../utils/dailyChallenges.js'
import { AudioAreaContext } from '../../context/AudioAreaContext.js'
import { useAmbient } from '../../hooks/useGameAudio.js'
import { playEffect, setAudioArea } from '../../utils/gameAudio.js'

import GameLayout from '../layout/GameLayout'
import GameNavigation from '../layout/GameNavigation'
import GamePanel from '../ui/GamePanel'
import GameIcon from '../ui/GameIcon'
import PlayerBar from './PlayerBar'
import RewardsPanel from './RewardsPanel'
import {
  getGardenProgress,
  getPlayerRewards,
  upgradeBuilding,
} from '../../services/api'
import { LEARNING_AREAS } from '../../constants/learningAreas.js'
import { readGardenProgress } from '../../utils/gardenProgress.js'
import {
  createScenePreparation,
  prepareScene,
} from '../../utils/scenePreparation.js'
import gardenPanorama from '../../assets/scenes/garden/garden-world.webp'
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

const ENTRY_AREAS = ['market', 'library', 'garden']

const AREA_RESOURCES = {
  market: LEARNING_AREAS.market,
  library: LEARNING_AREAS.library,
  garden: {
    panorama: gardenPanorama,
    getProgress: async () => readGardenProgress(await getGardenProgress()),
  },
}

function GameDashboardContent({
  user,
  isGuest,
  onHome,
  onLogout,
  onRegister,
  loggingOut,
  error,
  prepared,
}) {
  const { companionImage: lynx, companionLabel } = useAvatarSelection()

  const [dailyOpen, setDailyOpen] = useState(false)
  const [parentOpen, setParentOpen] = useState(false)
  const [selectedBuilding, setSelectedBuilding] = useState(null)
  const [isMoving, setIsMoving] = useState(false)
  const [activeScene, setActiveScene] = useState('city')
  const [areaProgress, setAreaProgress] = useState({})
  const [entering, setEntering] = useState(false)
  const [entryError, setEntryError] = useState('')
  const [preparation] = useState(createScenePreparation)
  const entryRequest = useRef(null)
  const [rewards, setRewards] = useState(prepared.rewards)
  const [rewardStatus, setRewardStatus] = useState('ready')
  const [rewardRevision, setRewardRevision] = useState(0)
  const [upgrading, setUpgrading] = useState(false)
  const [upgradeError, setUpgradeError] = useState('')
  const upgradePending = useRef(false)
  const playerId = user?.id
  useLayoutEffect(() => {
    setAudioArea(activeScene)
    if (ENTRY_AREAS.includes(activeScene)) playEffect('entry')
    return () => setAudioArea('')
  }, [activeScene])
  useAmbient(activeScene === 'city')

  useEffect(() => {
    if (isGuest || !playerId || rewardRevision === 0) return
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
      withGuestDaily(() => recordGuestDaily(window.localStorage, area)).catch(
        () => {},
      )
    } else {
      refreshRewards()
    }
  }

  const cityMapRef = useRef(null)

  const building = BUILDINGS.find((item) => item.id === selectedBuilding)

  useEffect(() => {
    return () => {
      entryRequest.current = null
      preparation.clear()
    }
  }, [preparation])

  function cancelEntry() {
    entryRequest.current = null
    preparation.clear()
    setEntering(false)
    setEntryError('')
  }

  function prepareArea(buildingId) {
    if (
      !ENTRY_AREAS.includes(buildingId) ||
      Object.hasOwn(areaProgress, buildingId)
    )
      return
    return preparation.prepare(buildingId, () =>
      prepareScene({ isGuest, ...AREA_RESOURCES[buildingId] }),
    )
  }

  function warmArea(buildingId) {
    prepareArea(buildingId)?.catch(() => {})
  }

  function returnToCity() {
    cancelEntry()
    setActiveScene('city')
    setSelectedBuilding(null)
  }

  async function handleUpgrade(buildingId, targetLevel) {
    if (
      upgradePending.current ||
      entryRequest.current ||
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
      playEffect('upgrade')
      return
    }
    upgradePending.current = true
    setUpgrading(true)
    try {
      setRewards(await upgradeBuilding(buildingId, targetLevel))
      playEffect('upgrade')
    } catch {
      setUpgradeError('Nadogradnja nije potvrđena. Provjeravamo stanje grada.')
      refreshRewards()
    } finally {
      upgradePending.current = false
      setUpgrading(false)
    }
  }

  function handleDailyReward(result) {
    if (isGuest) {
      if (result?.awardedCoins)
        setRewards((previous) => ({
          ...previous,
          coins: previous.coins + result.awardedCoins,
          dailyBonusCoins:
            (previous.dailyBonusCoins ?? 0) + result.awardedCoins,
        }))
    } else {
      refreshRewards()
    }
  }

  function visitDailyArea(area) {
    setDailyOpen(false)
    if (
      activeScene !== 'city' ||
      isMoving ||
      upgradePending.current ||
      entryRequest.current ||
      !ENTRY_AREAS.includes(area)
    )
      return
    cityMapRef.current?.moveToBuilding(area)
  }

  function handleNavigate(page) {
    if (upgradePending.current) return
    if (
      page === 'progress' &&
      !isGuest &&
      playerId &&
      activeScene === 'city' &&
      !isMoving &&
      !entryRequest.current
    ) {
      setParentOpen(true)
      return
    }
    if (
      page === 'missions' &&
      activeScene === 'city' &&
      !isMoving &&
      !entryRequest.current
    ) {
      setDailyOpen(true)
      return
    }
    if (page === 'home') {
      cancelEntry()
      onHome()
      return
    }

    if (page === 'world') {
      returnToCity()
    }

    if (page === 'achievements' && !isMoving) {
      cancelEntry()
      setSelectedBuilding(null)
      setActiveScene('achievements')
      refreshRewards()
    }
  }

  function handleSelectBuilding(buildingId) {
    if (upgradePending.current) return
    if (buildingId === null) cancelEntry()
    setUpgradeError('')
    setSelectedBuilding(buildingId)
  }

  async function handleEnterBuilding(buildingId) {
    if (
      upgradePending.current ||
      entryRequest.current ||
      !ENTRY_AREAS.includes(buildingId)
    )
      return

    if (!Object.hasOwn(areaProgress, buildingId)) {
      const request = {}
      entryRequest.current = request
      setEntering(true)
      setEntryError('')
      try {
        const prepared = await prepareArea(buildingId)
        if (entryRequest.current !== request) return
        setAreaProgress((previous) => ({
          ...previous,
          [buildingId]: prepared.ids,
        }))
      } catch {
        if (entryRequest.current === request)
          setEntryError('Oblast nije spremna. Pokušaj ponovo.')
        return
      } finally {
        if (entryRequest.current === request) {
          entryRequest.current = null
          setEntering(false)
        }
      }
    }

    setActiveScene(buildingId)
    setSelectedBuilding(null)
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
          isMoving
            ? ['home', 'world']
            : [
                'home',
                'world',
                'achievements',
                ...(activeScene === 'city' && !entering && !upgrading
                  ? ['missions', ...(!isGuest && playerId ? ['progress'] : [])]
                  : []),
              ]
        }
        onNavigate={handleNavigate}
        dailyChallenges
      />

      <PlayerBar
        user={user}
        isGuest={isGuest}
        onLogout={() => {
          cancelEntry()
          onLogout()
        }}
        onRegister={() => {
          cancelEntry()
          onRegister()
        }}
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
              onPrepareBuilding={warmArea}
              onMovementChange={setIsMoving}
              interactionDisabled={upgrading}
            />
          </div>

          {Object.hasOwn(areaProgress, 'market') && (
            <div hidden={activeScene !== 'market'}>
              <AudioAreaContext.Provider value={activeScene === 'market'}>
                <MarketScene
                  initialProgress={areaProgress.market}
                  onBack={() => {
                    returnToCity()
                    setSelectedBuilding('market')
                  }}
                  onProgressChange={handleProgressChange}
                />
              </AudioAreaContext.Provider>
            </div>
          )}

          {Object.hasOwn(areaProgress, 'library') && (
            <div hidden={activeScene !== 'library'}>
              <AudioAreaContext.Provider value={activeScene === 'library'}>
                <MarketScene
                  area="library"
                  initialProgress={areaProgress.library}
                  onBack={() => {
                    returnToCity()
                    setSelectedBuilding('library')
                  }}
                  onProgressChange={handleProgressChange}
                />
              </AudioAreaContext.Provider>
            </div>
          )}

          {Object.hasOwn(areaProgress, 'garden') && (
            <div hidden={activeScene !== 'garden'}>
              <AudioAreaContext.Provider value={activeScene === 'garden'}>
                <GardenScene
                  isGuest={isGuest}
                  initialProgress={areaProgress.garden}
                  onBack={() => {
                    returnToCity()
                    setSelectedBuilding('garden')
                  }}
                  onProgressChange={handleProgressChange}
                />
              </AudioAreaContext.Provider>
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
            entering={entering}
            entryError={entryError}
            upgradeError={upgradeError}
            onUpgrade={handleUpgrade}
            onRetry={refreshRewards}
            onEnter={
              ['market', 'library', 'garden'].includes(building.id)
                ? handleEnterBuilding
                : undefined
            }
            onClose={() => {
              cancelEntry()
              setSelectedBuilding(null)
            }}
          />
        ) : (
          <AdventurePanel
            isGuest={isGuest}
            isMoving={isMoving}
            onExplore={handleExplore}
          />
        )}
      </div>

      {dailyOpen && (
        <DailyChallenges
          isGuest={isGuest}
          onClose={() => setDailyOpen(false)}
          onVisit={visitDailyArea}
          onReward={handleDailyReward}
        />
      )}
      {parentOpen && !isGuest && playerId && (
        <ChildFamilyDialog onClose={() => setParentOpen(false)} />
      )}
      <AudioControls />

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
    <AvatarProvider
      key={accountKey}
      isGuest={props.isGuest}
      initialSelection={props.prepared.selection}
    >
      <GameDashboardContent {...props} />
    </AvatarProvider>
  )
}
