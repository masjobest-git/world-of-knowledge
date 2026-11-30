import { useState } from 'react'

import GamePanel from '../ui/GamePanel'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'

import MarketWorld from './MarketWorld'
import ActivityScene from '../activities/ActivityScene'

import useMovement from '../../hooks/useMovement'

import { MARKET_STALLS, MARKET_QUESTS } from '../../constants/marketQuests.js'

import {
  MARKET_NODES,
  MARKET_CONNECTIONS,
  MARKET_ENTRANCES,
  INITIAL_MARKET_NODE,
} from '../../constants/marketPaths.js'

import {
  getCurrentQuest,
  completeQuest,
  getStallProgress,
  getStallEntryQuest,
  getNextReplayQuest,
} from '../../utils/questProgress.js'

import './MarketScene.css'

const NPC_SYMBOLS = {
  fruit: '👨🏻‍🍳',
  vegetables: '👩🏻‍🌾',
  orders: '👨🏻‍🌾',
  bakery: '👨🏻‍🌾',
  distribution: '👩🏻‍🌾',
  shop: '👨🏻‍🌾',
}

export default function MarketScene({ onBack }) {
  const [completedIds, setCompletedIds] = useState([])
  const [activeStall, setActiveStall] = useState(null)
  const [phase, setPhase] = useState('explore')
  const [replayQuestId, setReplayQuestId] = useState(null)

  const { position, companionPosition, direction, isMoving, moveTo } =
    useMovement(MARKET_NODES, MARKET_CONNECTIONS, INITIAL_MARKET_NODE)

  const nextQuest = getCurrentQuest(MARKET_QUESTS, completedIds)
  const quest = replayQuestId
    ? MARKET_QUESTS.find((item) => item.id === replayQuestId)
    : nextQuest

  const stall = MARKET_STALLS.find((item) => item.id === activeStall)

  const currentStall = MARKET_STALLS.find(
    (item) => item.id === nextQuest?.stall,
  )

  const isInsideStall = phase === 'activity' || phase === 'stall-completed'

  const displayedStallId = isInsideStall
    ? activeStall
    : (nextQuest?.stall ?? MARKET_STALLS.at(-1)?.id)

  const displayedQuests = MARKET_QUESTS.filter(
    (item) => item.stall === displayedStallId,
  )

  const stallProgress = getStallProgress(
    MARKET_QUESTS,
    displayedStallId,
    completedIds,
  )

  const sceneTitle = isInsideStall ? (stall?.name ?? 'Pijaca') : 'Pijaca'

  function returnToMarket() {
    setReplayQuestId(null)
    setActiveStall(null)
    setPhase('explore')
  }

  function handleBack() {
    if (isMoving) {
      return
    }

    if (isInsideStall || phase === 'completed') {
      returnToMarket()
      return
    }

    onBack()
  }

  function visitStall(stallId) {
    if (phase !== 'explore' || isMoving) {
      return
    }

    const entryQuest = getStallEntryQuest(MARKET_QUESTS, stallId, completedIds)

    if (!entryQuest) {
      return
    }

    const destination = MARKET_ENTRANCES[stallId]

    if (!destination) {
      return
    }

    setActiveStall(stallId)
    setPhase('walking')

    const started = moveTo(destination, () => {
      setReplayQuestId(
        completedIds.includes(entryQuest.id) ? entryQuest.id : null,
      )
      setPhase('activity')
    })

    if (!started) {
      setActiveStall(null)
      setPhase('explore')
    }
  }

  function finishQuest() {
    if (!quest || quest.stall !== activeStall || phase !== 'activity') {
      return
    }

    if (replayQuestId) {
      const nextReplay = getNextReplayQuest(
        MARKET_QUESTS,
        replayQuestId,
        completedIds,
      )

      if (nextReplay) {
        setReplayQuestId(nextReplay.id)
      } else {
        returnToMarket()
      }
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
    if (!nextQuest) {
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
          disabled={isMoving}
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
          <MarketWorld
            quest={nextQuest}
            completedIds={completedIds}
            position={position}
            companionPosition={companionPosition}
            direction={direction}
            isMoving={isMoving}
            onSelectStall={visitStall}
          />

          <p className="market-scene__instruction" role="status">
            {isMoving
              ? `Idemo do tezge: ${stall?.name}...`
              : currentStall
                ? `Sljedeća oblast: ${currentStall.name}. Možeš posjetiti i završene tezge.`
                : 'Bravo! Završio si sve oblasti na Pijaci. Odaberi tezgu za vježbanje.'}
          </p>
        </>
      )}

      {phase === 'activity' && quest && stall && (
        <ActivityScene
          key={quest.id}
          quest={quest}
          npcName={stall.npc}
          npcSymbol={NPC_SYMBOLS[stall.id]}
          totalQuestions={stallProgress.total}
          onComplete={finishQuest}
        />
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
