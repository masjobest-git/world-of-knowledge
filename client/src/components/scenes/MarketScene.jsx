import { useEffect, useRef, useState } from 'react'

import GamePanel from '../ui/GamePanel'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'

import MarketWorld from './MarketWorld'
import ActivityScene from '../activities/ActivityScene'

import useMovement from '../../hooks/useMovement'
import { useAuth } from '../../context/AuthContext'
import { getMarketProgress, submitMarketAnswer } from '../../services/api'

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

export default function MarketScene({ onBack, onProgressChange }) {
  const { user } = useAuth()

  return (
    <MarketSession
      key={user ? `player-${user.id}` : 'guest'}
      registered={Boolean(user)}
      onBack={onBack}
      onProgressChange={onProgressChange}
    />
  )
}

function MarketSession({ registered, onBack, onProgressChange }) {
  const [completedIds, setCompletedIds] = useState([])
  const [activeStall, setActiveStall] = useState(null)
  const [phase, setPhase] = useState('explore')
  const [activeQuest, setActiveQuest] = useState(null)
  const [progressStatus, setProgressStatus] = useState(
    registered ? 'loading' : 'ready',
  )
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [pending, setPending] = useState(false)
  const requestPending = useRef(false)

  useEffect(() => {
    if (!registered) return
    let active = true

    getMarketProgress()
      .then((ids) => {
        if (active) {
          setCompletedIds(ids)
          setProgressStatus('ready')
        }
      })
      .catch(() => {
        if (active) setProgressStatus('error')
      })

    return () => {
      active = false
    }
  }, [registered, loadAttempt])

  const { position, companionPosition, direction, isMoving, moveTo } =
    useMovement(MARKET_NODES, MARKET_CONNECTIONS, INITIAL_MARKET_NODE)

  const nextQuest = getCurrentQuest(MARKET_QUESTS, completedIds)
  const quest = activeQuest
    ? MARKET_QUESTS.find((item) => item.id === activeQuest.id)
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
    setActiveQuest(null)
    setActiveStall(null)
    setPhase('explore')
  }

  function handleBack() {
    if (isMoving || requestPending.current) {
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
      setActiveQuest({
        id: entryQuest.id,
        replay: completedIds.includes(entryQuest.id),
      })
      setPhase('activity')
    })

    if (!started) {
      setActiveStall(null)
      setPhase('explore')
    }
  }

  async function validateAnswer(answer, localCorrect) {
    if (
      !quest ||
      quest.stall !== activeStall ||
      phase !== 'activity' ||
      requestPending.current
    )
      return null

    if (!registered) {
      if (localCorrect) {
        const updated = completeQuest(MARKET_QUESTS, quest.id, completedIds)
        setCompletedIds(updated)
        onProgressChange(updated.length)
      }
      return localCorrect
    }

    requestPending.current = true
    setPending(true)
    try {
      const response = await submitMarketAnswer(quest.id, answer)
      setCompletedIds(response.completedIds)
      if (response.correct) onProgressChange(response.completedIds.length)
      return response.correct
    } catch {
      return null
    } finally {
      requestPending.current = false
      setPending(false)
    }
  }

  function finishQuest() {
    if (
      !quest ||
      quest.stall !== activeStall ||
      phase !== 'activity' ||
      requestPending.current ||
      !completedIds.includes(quest.id)
    )
      return

    if (activeQuest?.replay) {
      const nextReplay = getNextReplayQuest(
        MARKET_QUESTS,
        quest.id,
        completedIds,
      )
      if (nextReplay) {
        setActiveQuest({ id: nextReplay.id, replay: true })
      } else {
        returnToMarket()
      }
      return
    }

    if (!nextQuest || nextQuest.stall !== quest.stall) {
      setPhase('stall-completed')
      return
    }

    setActiveQuest({ id: nextQuest.id, replay: false })
  }

  function continueAdventure() {
    if (!nextQuest) {
      setPhase('completed')
      return
    }

    returnToMarket()
  }

  if (progressStatus !== 'ready') {
    return (
      <section className="market-scene">
        <GamePanel title="Pijaca">
          <p role={progressStatus === 'error' ? 'alert' : 'status'}>
            {progressStatus === 'error'
              ? 'Napredak nije učitan. Pokušaj ponovo.'
              : 'Učitavamo tvoj napredak...'}
          </p>
          {progressStatus === 'error' && (
            <GameButton
              onClick={() => {
                setProgressStatus('loading')
                setLoadAttempt((previous) => previous + 1)
              }}
            >
              Pokušaj ponovo
            </GameButton>
          )}
          <GameButton variant="secondary" onClick={onBack}>
            ← Grad
          </GameButton>
        </GamePanel>
      </section>
    )
  }

  return (
    <section className="market-scene">
      <header className="market-scene__header">
        <GameButton
          variant="secondary"
          disabled={isMoving || pending}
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
          onValidate={validateAnswer}
          pending={pending}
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
