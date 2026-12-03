import { useNarration, useAmbient } from '../../hooks/useGameAudio.js'
import {
  isAudioAreaActive,
  playEffect,
  speakNarration,
} from '../../utils/gameAudio.js'
import SentenceWorkshop from '../activities/SentenceWorkshop'
import ObjectWorkshop from '../activities/ObjectWorkshop'
import AnimalWorkshop from '../activities/AnimalWorkshop'
import ArtWorkshop from '../activities/ArtWorkshop'
import NumberWorkshop from '../activities/NumberWorkshop'
import WordWorkshop from '../activities/WordWorkshop'
import { useEffect, useRef, useState } from 'react'

import GamePanel from '../ui/GamePanel'
import AreaCompletion from './AreaCompletion'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'

import MarketWorld from './MarketWorld'
import LibraryWorld from './LibraryWorld'
import ActivityScene from '../activities/ActivityScene'

import useMovement from '../../hooks/useMovement'
import { useAuth } from '../../context/AuthContext'
import { LEARNING_AREAS } from '../../constants/learningAreas.js'

import {
  getCurrentQuest,
  completeQuest,
  getStallProgress,
  getStallEntryQuest,
  getNextReplayQuest,
} from '../../utils/questProgress.js'

import './MarketScene.css'

function libraryNarration(stall) {
  const instructions = {
    alphabet: 'Poslušaj englesku riječ. Zatim složi slova.',
    numbers: 'Poslušaj engleski naziv broja i pažljivo prebroj perlice.',
    'colors-shapes':
      'Poslušaj engleski naziv. Izaberi odgovarajuću boju ili oblik.',
    animals: 'Poslušaj englesko uputstvo i pronađi životinju.',
    'everyday-objects': 'Poslušaj englesko uputstvo i pronađi predmet.',
    'simple-sentences': 'Poslušaj rečenicu i složi riječi pravim redosljedom.',
  }
  return instructions[stall] ?? 'Poslušaj uputstvo i riješi zadatak.'
}

const NPC_SYMBOLS = {
  fruit: '👨🏻‍🍳',
  vegetables: '👩🏻‍🌾',
  orders: '👨🏻‍🌾',
  bakery: '👨🏻‍🌾',
  distribution: '👩🏻‍🌾',
  shop: '👨🏻‍🌾',
}

export default function MarketScene({
  onBack,
  onProgressChange,
  area = 'market',
  initialProgress = null,
}) {
  const { user } = useAuth()
  const world = LEARNING_AREAS[area]

  return (
    <LearningSession
      world={world}
      key={`${area}-${user ? `player-${user.id}` : 'guest'}`}
      registered={Boolean(user)}
      initialProgress={initialProgress}
      onBack={onBack}
      onProgressChange={onProgressChange}
    />
  )
}

function LearningSession({
  registered,
  initialProgress,
  onBack,
  onProgressChange,
  world,
}) {
  const [completedIds, setCompletedIds] = useState(initialProgress ?? [])
  const [activeStall, setActiveStall] = useState(null)
  const [phase, setPhase] = useState('explore')
  const [activeQuest, setActiveQuest] = useState(null)
  const [progressStatus, setProgressStatus] = useState(
    registered && initialProgress === null ? 'loading' : 'ready',
  )
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [pending, setPending] = useState(false)
  const requestPending = useRef(false)

  useEffect(() => {
    if (!registered || (initialProgress !== null && loadAttempt === 0)) return
    let active = true

    world
      .getProgress()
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
  }, [registered, initialProgress, loadAttempt, world])

  const { position, companionPosition, direction, isMoving, moveTo } =
    useMovement(world.nodes, world.connections, world.initialNode)

  const nextQuest = getCurrentQuest(world.quests, completedIds)
  const quest = activeQuest
    ? world.quests.find((item) => item.id === activeQuest.id)
    : nextQuest

  useNarration(
    phase === 'activity' && quest && world.id === 'library'
      ? libraryNarration(quest.stall)
      : phase === 'completed'
        ? 'Bravo, mali istraživaču! Uspješno si završio sve zadatke u ovoj oblasti!'
        : '',
    quest?.id,
  )
  useAmbient(phase === 'explore')

  const stall = world.stalls.find((item) => item.id === activeStall)

  const currentStall = world.stalls.find((item) => item.id === nextQuest?.stall)

  const followingStall = stall
    ? world.stalls[world.stalls.indexOf(stall) + 1]
    : null
  const continuationStall =
    followingStall &&
    getStallEntryQuest(world.quests, followingStall.id, completedIds)
      ? followingStall
      : null

  const isInsideStall = phase === 'activity' || phase === 'stall-completed'

  const displayedStallId = isInsideStall
    ? activeStall
    : (nextQuest?.stall ?? world.stalls.at(-1)?.id)

  const displayedQuests = world.quests.filter(
    (item) => item.stall === displayedStallId,
  )

  const stallProgress = getStallProgress(
    world.quests,
    displayedStallId,
    completedIds,
  )

  const sceneTitle = isInsideStall ? (stall?.name ?? world.title) : world.title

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
    if (
      (phase !== 'explore' && phase !== 'stall-completed') ||
      isMoving ||
      requestPending.current
    ) {
      return
    }

    const entryQuest = getStallEntryQuest(world.quests, stallId, completedIds)

    if (!entryQuest) {
      return
    }

    if (world.directEntry) {
      setActiveStall(stallId)
      setActiveQuest({
        id: entryQuest.id,
        replay: completedIds.includes(entryQuest.id),
      })
      setPhase('activity')
      return
    }

    const destination = world.entrances[stallId]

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

  function answerAudio(correct, newlyCompleted) {
    if (!isAudioAreaActive(world.id)) return
    playEffect(correct ? (newlyCompleted ? 'reward' : 'correct') : 'wrong')
    if (!correct) speakNarration('Pokušaj ponovo. Možeš koristiti pomoć.', true)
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
        const updated = completeQuest(world.quests, quest.id, completedIds)
        setCompletedIds(updated)
        onProgressChange(updated.length, world.id)
      }
      answerAudio(
        localCorrect,
        localCorrect && !completedIds.includes(quest.id),
      )
      return localCorrect
    }

    requestPending.current = true
    setPending(true)
    try {
      const response = await world.submitAnswer(quest.id, answer)
      setCompletedIds(response.completedIds)
      if (response.correct)
        onProgressChange(response.completedIds.length, world.id)
      answerAudio(response.correct, response.newlyCompleted)
      return response.correct
    } catch {
      return null
    } finally {
      requestPending.current = false
      setPending(false)
    }
  }

  function reviewActivity(id) {
    if (
      requestPending.current ||
      phase !== 'activity' ||
      world.id !== 'library' ||
      !completedIds.includes(id) ||
      !world.quests.some((item) => item.id === id && item.stall === activeStall)
    )
      return
    setActiveQuest({ id, replay: true })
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
        world.quests,
        quest.id,
        completedIds,
      )
      if (nextReplay) {
        setActiveQuest({ id: nextReplay.id, replay: true })
      } else if (
        stallProgress.total > 0 &&
        stallProgress.completed === stallProgress.total
      ) {
        setPhase('stall-completed')
        if (isAudioAreaActive(world.id)) playEffect('workshop')
      } else {
        returnToMarket()
      }
      return
    }

    if (!nextQuest || nextQuest.stall !== quest.stall) {
      setPhase('stall-completed')
      if (isAudioAreaActive(world.id)) playEffect('workshop')
      return
    }

    setActiveQuest({ id: nextQuest.id, replay: false })
  }

  function continueAdventure() {
    if (requestPending.current || phase !== 'stall-completed') return
    if (continuationStall) {
      visitStall(continuationStall.id)
    } else if (!nextQuest) {
      setPhase('completed')
    } else {
      returnToMarket()
    }
  }

  if (progressStatus !== 'ready') {
    return (
      <section className="market-scene">
        <GamePanel title={world.title}>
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
    <section
      className={`market-scene ${world.directEntry ? 'library-scene' : ''}`}
    >
      <header className="market-scene__header">
        <GameButton
          variant="secondary"
          disabled={isMoving || pending}
          onClick={handleBack}
        >
          {isInsideStall || phase === 'completed'
            ? `← ${world.backLabel}`
            : '← Grad'}
        </GameButton>

        <h1>{sceneTitle}</h1>

        <span className="market-scene__score">
          <GameIcon name="check" size="small" />

          {isInsideStall
            ? `${stallProgress.completed}/${stallProgress.total}`
            : `${completedIds.length}/${world.quests.length}`}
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
          {world.directEntry ? (
            <LibraryWorld
              world={world}
              completedIds={completedIds}
              onSelectStall={visitStall}
            />
          ) : (
            <MarketWorld
              world={world}
              quest={nextQuest}
              completedIds={completedIds}
              position={position}
              companionPosition={companionPosition}
              direction={direction}
              isMoving={isMoving}
              onSelectStall={visitStall}
            />
          )}

          <p className="market-scene__instruction" role="status">
            {isMoving
              ? `${world.walking}: ${stall?.name}...`
              : currentStall
                ? `Sljedeća oblast: ${currentStall.name}. ${world.replay}`
                : world.finished}
          </p>
        </>
      )}

      {phase === 'activity' &&
        quest &&
        stall &&
        (quest.activity.type === 'spelling' ? (
          <WordWorkshop
            key={quest.id}
            quest={quest}
            quests={world.quests}
            completedIds={completedIds}
            onReview={reviewActivity}
            onComplete={finishQuest}
            onValidate={validateAnswer}
            pending={pending}
          />
        ) : quest.stall === 'numbers' && world.id === 'library' ? (
          <NumberWorkshop
            key={quest.id}
            quest={quest}
            quests={world.quests}
            completedIds={completedIds}
            onReview={reviewActivity}
            onComplete={finishQuest}
            onValidate={validateAnswer}
            pending={pending}
          />
        ) : quest.stall === 'colors-shapes' && world.id === 'library' ? (
          <ArtWorkshop
            key={quest.id}
            quest={quest}
            quests={world.quests}
            completedIds={completedIds}
            onReview={reviewActivity}
            onComplete={finishQuest}
            onValidate={validateAnswer}
            pending={pending}
          />
        ) : quest.stall === 'animals' && world.id === 'library' ? (
          <AnimalWorkshop
            key={quest.id}
            quest={quest}
            quests={world.quests}
            completedIds={completedIds}
            onReview={reviewActivity}
            onComplete={finishQuest}
            onValidate={validateAnswer}
            pending={pending}
          />
        ) : quest.stall === 'everyday-objects' && world.id === 'library' ? (
          <ObjectWorkshop
            quest={quest}
            quests={world.quests}
            completedIds={completedIds}
            onReview={reviewActivity}
            onComplete={finishQuest}
            onValidate={validateAnswer}
            pending={pending}
          />
        ) : quest.stall === 'simple-sentences' && world.id === 'library' ? (
          <SentenceWorkshop
            quest={quest}
            quests={world.quests}
            completedIds={completedIds}
            onReview={reviewActivity}
            onComplete={finishQuest}
            onValidate={validateAnswer}
            pending={pending}
          />
        ) : (
          <ActivityScene
            key={quest.id}
            quest={quest}
            npcName={stall.npc}
            npcSymbol={stall.symbol ?? NPC_SYMBOLS[stall.id]}
            areaTitle={world.title}
            backgroundImage={world.activityBackground}
            totalQuestions={stallProgress.total}
            onComplete={finishQuest}
            onValidate={validateAnswer}
            pending={pending}
          />
        ))}

      {phase === 'stall-completed' && stall && (
        <AreaCompletion
          name={stall.name}
          total={stallProgress.total}
          nextName={continuationStall?.name}
          nextAvailable={Boolean(continuationStall)}
          replay={Boolean(activeQuest?.replay)}
          onContinue={continueAdventure}
          returnLabel={nextQuest ? world.returnLabel : 'Završi avanturu'}
        />
      )}

      {phase === 'completed' && (
        <GamePanel title="Bravo, mali istraživaču!">
          <div className="market-scene__completed">
            <GameIcon name="trophy" size="xlarge" />

            <h2>{world.victory}</h2>

            <p>
              Uspješno si riješio svih {world.quests.length} {world.subject}.
            </p>

            <GameButton variant="success" onClick={returnToMarket}>
              {world.returnLabel}
            </GameButton>
          </div>
        </GamePanel>
      )}
    </section>
  )
}
