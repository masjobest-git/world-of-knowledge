import { useEffect, useState } from 'react'

import GamePanel from '../ui/GamePanel'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'

import PlayerCharacter from '../characters/PlayerCharacter'
import Companion from '../characters/Companion'
import ActivityRenderer from '../activities/ActivityRenderer'

import { MARKET_STALLS, MARKET_QUESTS } from '../../constants/marketQuests.js'

import { BUILDINGS, getBuildingLevel } from '../../constants/buildings'

import {
  getCurrentQuest,
  completeQuest,
  getStallProgress,
  isStallUnlocked,
} from '../../utils/questProgress.js'

import './MarketScene.css'
import './MarketStalls.css'

const market = BUILDINGS.find((building) => building.id === 'market')

const stallImage = getBuildingLevel(market, 1).image

const INITIAL_POSITION = { x: 50, y: 76 }

const NPC_SYMBOLS = {
  fruit: '👩🏻‍🌾',
  vegetables: '👨🏻‍🌾',
  orders: '👩🏻‍🌾',
  bakery: '👨🏻‍🍳',
  distribution: '👩🏻‍🌾',
  shop: '👨🏻‍🌾',
}

export default function MarketScene({ onBack }) {
  const [completedIds, setCompletedIds] = useState([])
  const [activeStall, setActiveStall] = useState(null)
  const [phase, setPhase] = useState('explore')
  const [position, setPosition] = useState(INITIAL_POSITION)
  const [direction, setDirection] = useState('right')

  const quest = getCurrentQuest(MARKET_QUESTS, completedIds)

  const stall = MARKET_STALLS.find((item) => item.id === activeStall)

  const currentStall = MARKET_STALLS.find((item) => item.id === quest?.stall)

  const isInsideStall = phase === 'activity' || phase === 'stall-completed'

  const displayedStallId = isInsideStall
    ? activeStall
    : (quest?.stall ?? MARKET_STALLS.at(-1)?.id)

  const displayedQuests = MARKET_QUESTS.filter(
    (item) => item.stall === displayedStallId,
  )

  const stallProgress = getStallProgress(
    MARKET_QUESTS,
    displayedStallId,
    completedIds,
  )

  const sceneTitle = isInsideStall ? (stall?.name ?? 'Pijaca') : 'Pijaca'

  useEffect(() => {
    if (phase !== 'walking') {
      return
    }

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    const timer = window.setTimeout(
      () => setPhase('activity'),
      reducedMotion ? 0 : 1000,
    )

    return () => window.clearTimeout(timer)
  }, [phase])

  function returnToMarket() {
    setActiveStall(null)
    setPhase('explore')
  }

  function handleBack() {
    if (phase === 'walking') {
      return
    }

    if (isInsideStall || phase === 'completed') {
      returnToMarket()
      return
    }

    onBack()
  }

  function visitStall(stallId) {
    if (!quest || quest.stall !== stallId || phase !== 'explore') {
      return
    }

    if (!isStallUnlocked(MARKET_QUESTS, stallId, completedIds)) {
      return
    }

    const destination = MARKET_STALLS.find((item) => item.id === stallId)

    if (!destination) {
      return
    }

    setDirection(destination.position.x >= position.x ? 'right' : 'left')

    setActiveStall(stallId)
    setPosition(destination.position)
    setPhase('walking')
  }

  function finishQuest() {
    if (!quest || phase !== 'activity') {
      return
    }

    const updated = completeQuest(MARKET_QUESTS, quest.id, completedIds)

    if (updated === completedIds) {
      return
    }

    const progress = getStallProgress(MARKET_QUESTS, quest.stall, updated)

    setCompletedIds(updated)

    if (progress.isCompleted) {
      setPhase('stall-completed')
      return
    }

    setPhase('activity')
  }

  function continueAdventure() {
    if (!quest) {
      setPhase('completed')
      return
    }

    returnToMarket()
  }

  return (
    <section className="market-scene">
      <header className="market-scene__header">
        <GameButton
          variant="secondary"
          disabled={phase === 'walking'}
          onClick={handleBack}
        >
          {isInsideStall || phase === 'completed' ? '← Pijaca' : '← Grad'}
        </GameButton>

        <h1>{sceneTitle}</h1>

        <span className="market-scene__score">
          <GameIcon name="check" size="small" />

          {isInsideStall
            ? `${stallProgress.completed}/${stallProgress.total}`
            : `${completedIds.length}/${MARKET_QUESTS.length}`}
        </span>
      </header>

      {isInsideStall && (
        <div
          className="market-scene__progress"
          aria-label={`Napredak: ${stallProgress.completed} od ${stallProgress.total}`}
        >
          {displayedQuests.map((item) => (
            <span
              key={item.id}
              className={
                completedIds.includes(item.id)
                  ? 'is-completed'
                  : quest?.id === item.id
                    ? 'is-current'
                    : ''
              }
            />
          ))}
        </div>
      )}

      {(phase === 'explore' || phase === 'walking') && (
        <>
          <div className="market-scene__viewport">
            <div className="market-scene__world market-scene__world--six">
              <div className="market-scene__path" />

              {MARKET_STALLS.map((item) => {
                const progress = getStallProgress(
                  MARKET_QUESTS,
                  item.id,
                  completedIds,
                )

                const unlocked = isStallUnlocked(
                  MARKET_QUESTS,
                  item.id,
                  completedIds,
                )

                const available =
                  unlocked && !progress.isCompleted && quest?.stall === item.id

                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`market-stall market-stall--${item.id} ${
                      available ? 'is-available' : ''
                    }`}
                    disabled={!available || phase === 'walking'}
                    onClick={() => visitStall(item.id)}
                    aria-label={`${item.name}, ${progress.completed} od ${progress.total} zadataka`}
                  >
                    <span className="market-stall__status">
                      {progress.isCompleted ? (
                        <GameIcon name="check" />
                      ) : available ? (
                        '!'
                      ) : (
                        <GameIcon name="lock" />
                      )}
                    </span>

                    <img src={stallImage} alt="" draggable="false" />

                    <span className="market-stall__npc">
                      {NPC_SYMBOLS[item.id]}
                    </span>

                    <strong>{item.name}</strong>

                    <span>
                      {item.npc} · {progress.completed}/{progress.total}
                    </span>
                  </button>
                )
              })}

              <Companion
                position={position}
                direction={direction}
                isMoving={phase === 'walking'}
              />

              <PlayerCharacter
                position={position}
                direction={direction}
                isMoving={phase === 'walking'}
              />
            </div>
          </div>

          <p className="market-scene__instruction" role="status">
            {phase === 'walking'
              ? `Idemo do tezge: ${stall?.name}...`
              : currentStall
                ? `Sljedeća oblast: ${currentStall.name}. Posjeti označenu tezgu.`
                : 'Bravo! Završio si sve oblasti na Pijaci.'}
          </p>
        </>
      )}

      {phase === 'activity' && quest && (
        <GamePanel title={`Zadatak ${quest.position}/${stallProgress.total}`}>
          <div className="market-dialogue">
            <span className="market-dialogue__npc">
              {NPC_SYMBOLS[stall?.id]}
            </span>

            <div className="market-dialogue__message">
              <h2>{stall?.npc}</h2>
              <p>{quest.dialogue}</p>
            </div>
          </div>

          <ActivityRenderer
            key={quest.id}
            activity={quest.activity}
            onComplete={finishQuest}
          />
        </GamePanel>
      )}

      {phase === 'stall-completed' && stall && (
        <GamePanel title="Čestitamo!">
          <div className="market-scene__completed">
            <GameIcon name="trophy" size="xlarge" />

            <h2>Savladao si oblast: {stall.name}!</h2>

            <p>Uspješno si riješio svih {stallProgress.total} zadataka.</p>

            {currentStall && (
              <p>
                Otključana je nova oblast: <strong>{currentStall.name}</strong>.
              </p>
            )}

            <GameButton variant="success" onClick={continueAdventure}>
              {currentStall
                ? `Nastavi na: ${currentStall.name}`
                : 'Završi avanturu'}
            </GameButton>
          </div>
        </GamePanel>
      )}

      {phase === 'completed' && (
        <GamePanel title="Bravo, mali istraživaču!">
          <div className="market-scene__completed">
            <GameIcon name="trophy" size="xlarge" />

            <h2>Pomogao si svim trgovcima!</h2>

            <p>
              Uspješno si riješio svih {MARKET_QUESTS.length} matematičkih
              zadataka.
            </p>

            <GameButton variant="success" onClick={returnToMarket}>
              Vrati se na Pijacu
            </GameButton>
          </div>
        </GamePanel>
      )}
    </section>
  )
}
