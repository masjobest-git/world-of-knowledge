import { cancelSpeech } from '../../utils/gameAudio.js'
import { useEffect, useRef, useState } from 'react'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'
import { speakEnglish } from '../../utils/englishSpeech.js'
import { isActivityCorrect } from '../../utils/questProgress.js'
import {
  OBJECTS,
  getObjectTarget,
  getObjectPrompt,
  getObjectLayout,
  isObjectFound,
  canCheckObject,
} from '../../utils/objectWorkshop.js'
import background from '../../assets/scenes/library/objects/object-workshop.webp'
import './WordWorkshop.css'
import './ObjectWorkshop.css'

const images = Object.fromEntries(
  Object.entries(
    import.meta.glob('../../assets/scenes/library/objects/items/*.webp', {
      eager: true,
      import: 'default',
    }),
  ).map(([path, url]) => [path.split('/').pop().replace('.webp', ''), url]),
)

function ObjectLesson({ quest, onComplete, onValidate, pending }) {
  const { activity } = quest
  const target = getObjectTarget(activity)
  const [phase, setPhase] = useState('discover')
  const [found, setFound] = useState(null)
  const [answer, setAnswer] = useState(null)
  const [guided, setGuided] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [audioMessage, setAudioMessage] = useState('')
  const submitting = useRef(false)
  const locked = pending || completed
  const layout = getObjectLayout(activity, quest.position, phase === 'discover')
  const prompt = completed ? 'Well done!' : getObjectPrompt(activity, phase)

  useEffect(() => () => cancelSpeech(), [])

  function pronounce(text, automatic = false) {
    setAudioMessage(
      speakEnglish(text, automatic)
        ? ''
        : 'Engleski glas nije dostupan. Pročitaj uputstvo.',
    )
  }

  function begin() {
    if (locked || submitting.current) return
    setFound(null)
    setAnswer(null)
    setGuided(false)
    setFeedback('')
    setPhase('find')
    pronounce(getObjectPrompt(activity, 'find'))
  }

  function chooseObject(word) {
    if (locked || submitting.current) return
    if (phase === 'discover') {
      pronounce(word)
      return
    }
    if (phase === 'find') {
      setFound(word)
      setFeedback('')
    }
  }

  function chooseAnswer(index) {
    if (locked || submitting.current || phase !== 'match') return
    setAnswer(index)
    setFeedback('')
    pronounce(activity.options[index])
  }

  async function check() {
    if (locked || submitting.current) return
    if (phase === 'find') {
      if (!isObjectFound(activity, found)) {
        setFeedback('Try again! Potraži drugi predmet.')
        return
      }
      setPhase('match')
      setGuided(false)
      setFeedback('Great! Izaberi engleski naziv.')
      pronounce(getObjectPrompt(activity, 'match'))
      return
    }
    if (phase !== 'match' || !canCheckObject(activity, found, answer)) return
    submitting.current = true
    try {
      const correct = await onValidate(
        answer,
        isActivityCorrect(activity, answer),
      )
      if (correct === null)
        setFeedback('Provjera nije uspjela. Pokušaj ponovo.')
      else if (!correct) setFeedback('Try again! Izaberi drugu riječ.')
      else {
        setCompleted(true)
        setGuided(false)
        setFeedback('Well done! Predmet je u našem rječniku.')
        pronounce(`Well done! ${target}.`, true)
      }
    } finally {
      submitting.current = false
    }
  }

  return (
    <>
      <header className="word-workshop__instruction">
        <span className="word-workshop__eyebrow">
          Misija {quest.position}/10
        </span>
        <h2 lang="en">{prompt}</h2>
        <button
          type="button"
          className="word-workshop__listen"
          onClick={() => pronounce(prompt)}
        >
          ▶ Poslušaj
        </button>
      </header>
      <div
        className="object-workshop__cabinet"
        aria-label="Pronađi predmet na policama"
      >
        {layout.map((word) => {
          if (word === null) return <div key="empty" aria-hidden="true" />
          const translation = OBJECTS[word]
          const selected = phase === 'find' ? found === word : target === word
          const highlighted = guided && phase === 'find' && target === word
          return (
            <button
              type="button"
              key={word}
              className={`object-workshop__item ${selected ? 'is-selected' : ''} ${highlighted ? 'is-hinted' : ''}`}
              disabled={locked || phase === 'match'}
              onClick={() => chooseObject(word)}
              aria-label={translation}
              aria-pressed={selected}
            >
              <img src={images[word]} alt="" draggable="false" />
              {phase === 'discover' && word === target && (
                <span lang="en">{word}</span>
              )}
            </button>
          )
        })}
      </div>
      <div className="object-workshop__feedback" role="status">
        {feedback ||
          audioMessage ||
          (guided
            ? phase === 'find'
              ? `Pronađi: ${OBJECTS[target]}.`
              : 'Poslušaj označenu riječ.'
            : '')}
      </div>
      <div className="object-workshop__tray">
        {phase === 'discover' ? (
          <button
            type="button"
            className="object-workshop__word"
            onClick={() => pronounce(target)}
          >
            <strong lang="en">▶ {target}</strong>
            <span>{OBJECTS[target]}</span>
          </button>
        ) : phase === 'find' ? (
          <p>Poslušaj uputstvo i klikni na predmet.</p>
        ) : (
          activity.options.map((word, index) => (
            <button
              type="button"
              key={word}
              lang="en"
              className={`object-workshop__word ${answer === index ? 'is-selected' : ''} ${guided && index === activity.correctIndex ? 'is-hinted' : ''}`}
              disabled={locked}
              aria-pressed={answer === index}
              onClick={() => chooseAnswer(index)}
            >
              {word}
            </button>
          ))
        )}
      </div>
      <div className="word-workshop__actions">
        {phase === 'discover' ? (
          <GameButton variant="success" onClick={begin}>
            Hajde da probamo <GameIcon name="check" size="small" />
          </GameButton>
        ) : (
          <>
            <GameButton
              variant="secondary"
              disabled={locked}
              onClick={() => setGuided((previous) => !previous)}
            >
              {guided ? 'Sakrij pomoć' : 'Pomoć'}
            </GameButton>
            <GameButton
              variant="success"
              disabled={
                pending ||
                (!completed &&
                  (phase === 'find' ? found === null : answer === null))
              }
              onClick={completed ? onComplete : check}
            >
              <GameIcon name="check" size="small" />
              {pending ? 'Provjera...' : completed ? 'Nastavi' : 'Provjeri'}
            </GameButton>
            <GameButton variant="secondary" disabled={locked} onClick={begin}>
              Ponovi
            </GameButton>
          </>
        )}
      </div>
    </>
  )
}

export default function ObjectWorkshop({
  quest,
  quests,
  completedIds,
  onReview,
  onComplete,
  onValidate,
  pending,
}) {
  const collection = quests.filter((item) => item.stall === quest.stall)
  const count = collection.filter((item) =>
    completedIds.includes(item.id),
  ).length

  return (
    <section
      className="activity-scene word-workshop object-workshop"
      aria-label="Danilova radionica predmeta"
    >
      <div className="word-workshop__stage">
        <img
          className="word-workshop__background"
          src={background}
          alt=""
          draggable="false"
        />
        <div className="word-workshop__title">
          <h2 lang="en">Everyday Objects</h2>
          <span>Danilova čarobna soba</span>
        </div>
        <ObjectLesson
          key={quest.id}
          quest={quest}
          onComplete={onComplete}
          onValidate={onValidate}
          pending={pending}
        />
        <aside
          className="word-workshop__collection"
          aria-label="Rječnik predmeta"
        >
          <h3 lang="en">
            Our Objects <span>{count}/10</span>
          </h3>
          <div className="word-workshop__collection-grid">
            {collection.map((item) => {
              const earned = completedIds.includes(item.id)
              const word = getObjectTarget(item.activity)
              return (
                <button
                  type="button"
                  key={item.id}
                  className={`word-workshop__collect ${earned ? 'is-earned' : ''} ${item.id === quest.id && earned ? 'is-current' : ''}`}
                  disabled={!earned || item.id === quest.id || pending}
                  onClick={() => onReview(item.id)}
                  aria-label={`Ponovi ${word}`}
                >
                  {earned ? (
                    <GameIcon name="check" size="small" />
                  ) : (
                    <span
                      className="word-workshop__collect-letter"
                      aria-hidden="true"
                    />
                  )}
                  <span lang="en">{word}</span>
                </button>
              )
            })}
          </div>
        </aside>
        <div
          className="word-workshop__progress"
          aria-label={`Otkriveno ${count} od 10 predmeta`}
        >
          {collection.map((item) => (
            <span
              key={item.id}
              className={
                completedIds.includes(item.id)
                  ? 'is-earned'
                  : item.id === quest.id
                    ? 'is-current'
                    : ''
              }
            >
              {completedIds.includes(item.id) && (
                <GameIcon name="check" size="small" />
              )}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
