import { useAmbient } from '../../hooks/useGameAudio.js'
import {
  isAudioAreaActive,
  playEffect,
  speakNarration,
} from '../../utils/gameAudio.js'
import GameButton from '../ui/GameButton'
import AreaCompletion from './AreaCompletion'
import GameIcon from '../ui/GameIcon'
import './MarketScene.css'
import './LibraryWorld.css'
import { useEffect, useRef, useState } from 'react'
import { GARDEN_QUESTS } from '../../constants/gardenQuests.js'
import {
  GARDEN_TOPICS,
  answerGuestGarden,
  getGardenEntry,
  readGardenProgress,
} from '../../utils/gardenProgress.js'
import { getGardenProgress, submitGardenAnswer } from '../../services/api.js'
import panorama from '../../assets/scenes/garden/garden-world.webp'
import GardenPlantWorkshop from './GardenPlantWorkshop'
import GardenAnimalWorkshop from './GardenAnimalWorkshop'
import GardenWaterWorkshop from './GardenWaterWorkshop'
import GardenWeatherWorkshop from './GardenWeatherWorkshop'
import GardenSeasonsWorkshop from './GardenSeasonsWorkshop'
import GardenEcologyWorkshop from './GardenEcologyWorkshop'
import { isPlantAnswer } from '../../utils/plantWorkshop.js'
import './GardenScene.css'

export default function GardenScene({
  isGuest,
  initialProgress = null,
  onBack,
  onProgressChange,
}) {
  const [ids, setIds] = useState(initialProgress ?? [])
  const [status, setStatus] = useState(
    isGuest || initialProgress !== null ? 'ready' : 'loading',
  )
  const [revision, setRevision] = useState(0)
  const [quest, setQuest] = useState(null)
  const [completedTopic, setCompletedTopic] = useState(null)
  const [replay, setReplay] = useState(false)
  const [selected, setSelected] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [solved, setSolved] = useState(false)
  const [pending, setPending] = useState(false)
  const [help, setHelp] = useState(false)
  const busy = useRef(false)
  useAmbient(!quest && !completedTopic)

  useEffect(() => {
    if (isGuest || (initialProgress !== null && revision === 0)) return
    let active = true
    getGardenProgress()
      .then((result) => {
        if (!active) return
        setIds(readGardenProgress(result))
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })
    return () => {
      active = false
    }
  }, [isGuest, initialProgress, revision])

  function enter(next, isReplay = next ? ids.includes(next.id) : false) {
    setCompletedTopic(null)
    setReplay(isReplay)
    setQuest(next)
    setSelected(null)
    setFeedback('')
    setSolved(false)
    setHelp(false)
  }

  async function checkAnswer(answer = selected) {
    if (busy.current || !isPlantAnswer(answer) || !quest || solved) return
    setSelected(answer)
    busy.current = true
    setPending(true)
    setFeedback('')
    try {
      const result = isGuest
        ? answerGuestGarden(quest.id, answer, ids)
        : await submitGardenAnswer(quest.id, answer)
      const nextIds = readGardenProgress(result.completedIds)
      setIds(nextIds)
      if (nextIds.length !== ids.length)
        onProgressChange(nextIds.length, 'garden')
      if (isAudioAreaActive('garden')) {
        playEffect(
          result.correct
            ? result.newlyCompleted
              ? 'reward'
              : 'correct'
            : 'wrong',
        )
        if (!result.correct)
          speakNarration('Pokušaj ponovo. Možeš koristiti pomoć.', true)
      }
      setSolved(result.correct)
      setFeedback(
        result.correct ? quest.fact : 'Pokušaj ponovo. Možeš koristiti pomoć.',
      )
    } catch {
      setFeedback('Odgovor nije potvrđen. Pokušaj ponovo.')
    } finally {
      setPending(false)
      busy.current = false
    }
  }

  function nextMission() {
    if (!quest || !solved || busy.current || !ids.includes(quest.id)) return
    const group = GARDEN_QUESTS.filter((item) => item.topic === quest.topic)
    const next = group.find((item) => item.position === quest.position + 1)
    if (next) {
      enter(next, replay)
    } else if (
      group.length > 0 &&
      group.every((item) => ids.includes(item.id))
    ) {
      if (isAudioAreaActive('garden')) playEffect('workshop')
      setCompletedTopic(quest.topic)
      setQuest(null)
    }
  }

  if (completedTopic) {
    const topicIndex = GARDEN_TOPICS.findIndex(
      (item) => item.id === completedTopic,
    )
    const topic = GARDEN_TOPICS[topicIndex]
    const following = GARDEN_TOPICS[topicIndex + 1]
    const entry = following?.ready ? getGardenEntry(following.id, ids) : null
    const group = GARDEN_QUESTS.filter((item) => item.topic === completedTopic)

    return (
      <section
        className="market-scene"
        aria-label={`Završena oblast: ${topic.name}`}
      >
        <header className="market-scene__header">
          <GameButton variant="secondary" onClick={() => enter(null)}>
            ← Bašta
          </GameButton>
          <h1>{topic.name}</h1>
          <span className="market-scene__score">
            <GameIcon name="check" size="small" />
            {group.length}/{group.length}
          </span>
        </header>
        <div
          className="market-scene__progress"
          aria-label={`Napredak: ${group.length} od ${group.length}`}
        >
          {group.map((item) => (
            <span key={item.id} className="is-completed" />
          ))}
        </div>
        <AreaCompletion
          name={topic.name}
          total={group.length}
          nextName={following?.name}
          nextAvailable={Boolean(entry)}
          replay={replay}
          onContinue={() => enter(entry ?? null)}
          returnLabel="Vrati se u Baštu"
        />
      </section>
    )
  }

  if (!quest) {
    return (
      <section
        className="market-scene garden-map-scene"
        aria-label="Bašta Svijeta znanja"
      >
        <header className="market-scene__header">
          <GameButton variant="secondary" onClick={onBack}>
            ← Grad
          </GameButton>
          <h1>Bašta</h1>
          <span className="market-scene__score">
            <GameIcon name="check" size="small" />
            {ids.length}/{GARDEN_QUESTS.length}
          </span>
        </header>
        <div className="library-world__viewport">
          <div className="library-world garden-map">
            <img
              className="library-world__terrain"
              src={panorama}
              width="1672"
              height="941"
              alt="Šest edukativnih kutaka Bašte"
              draggable="false"
            />
            {GARDEN_TOPICS.map((topic) => {
              const count = GARDEN_QUESTS.filter(
                (item) => item.topic === topic.id && ids.includes(item.id),
              ).length
              const ready = topic.ready
              const entry =
                status === 'ready' && ready
                  ? getGardenEntry(topic.id, ids)
                  : null
              return (
                <button
                  key={topic.id}
                  type="button"
                  className={`library-corner garden-map__location garden-map__location--${topic.id} ${count === 10 ? 'is-completed' : ''}`}
                  disabled={!entry}
                  onClick={() => enter(entry)}
                  aria-label={`${topic.name}, ${count} od 10 zadataka${!ready ? ', u pripremi' : !entry ? ', zaključano' : ''}`}
                >
                  <span className="library-corner__sign garden-map__sign">
                    <strong>{topic.name}</strong>
                    <span>
                      {!ready ? (
                        'U pripremi'
                      ) : (
                        <>
                          {count}/10{' '}
                          {count === 10 ? (
                            <GameIcon name="check" size="small" />
                          ) : !entry ? (
                            <GameIcon name="lock" size="small" />
                          ) : (
                            '›'
                          )}
                        </>
                      )}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
        {status === 'loading' ? (
          <p className="market-scene__instruction" role="status">
            Učitavamo tvoj napredak…
          </p>
        ) : status === 'error' ? (
          <div className="market-scene__instruction" role="alert">
            Napredak nije učitan.{' '}
            <GameButton
              variant="secondary"
              size="small"
              onClick={() => {
                setStatus('loading')
                setRevision((value) => value + 1)
              }}
            >
              Pokušaj ponovo
            </GameButton>
          </div>
        ) : (
          <p className="market-scene__instruction" role="status">
            Posjeti otvoreni kutak Bašte ili ponovi završenu oblast.
          </p>
        )}
      </section>
    )
  }

  const Workshop =
    quest.topic === 'ecology'
      ? GardenEcologyWorkshop
      : quest.topic === 'seasons'
        ? GardenSeasonsWorkshop
        : quest.topic === 'weather'
          ? GardenWeatherWorkshop
          : quest.topic === 'water'
            ? GardenWaterWorkshop
            : quest.topic === 'animals'
              ? GardenAnimalWorkshop
              : GardenPlantWorkshop

  return (
    <Workshop
      quest={quest}
      completedIds={ids}
      selected={selected}
      solved={solved}
      pending={pending}
      help={help}
      feedback={feedback}
      onSelect={(answer) => {
        if (busy.current || solved || !isPlantAnswer(answer)) return
        setSelected(answer)
        setFeedback('')
      }}
      onApply={checkAnswer}
      onNext={nextMission}
      onHelp={() => setHelp(true)}
      onReset={() => {
        if (busy.current || solved) return
        setSelected(null)
        setFeedback('')
        setHelp(false)
      }}
      onBack={() => enter(null)}
    />
  )
}
