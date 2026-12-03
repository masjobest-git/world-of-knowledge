import { cancelSpeech } from '../../utils/gameAudio.js'
import { useEffect, useId, useRef, useState } from 'react'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'
import { speakEnglish } from '../../utils/englishSpeech.js'
import { isActivityCorrect } from '../../utils/questProgress.js'
import {
  canCheckArt,
  getArtHint,
  getArtLesson,
  isArtCreationCorrect,
  isArtSelection,
} from '../../utils/artWorkshop.js'
import background from '../../assets/scenes/library/art/art-workshop.webp'
import './WordWorkshop.css'
import './ArtWorkshop.css'

const outlines = {
  circle: 'M50 8 A42 42 0 1 1 50 92 A42 42 0 1 1 50 8 Z',
  square:
    'M14 10 H86 Q90 10 90 14 V86 Q90 90 86 90 H14 Q10 90 10 86 V14 Q10 10 14 10 Z',
  triangle: 'M50 9 L94 87 Q95 90 91 90 H9 Q5 90 7 86 Z',
  rectangle:
    'M8 24 H92 Q95 24 95 28 V72 Q95 76 92 76 H8 Q5 76 5 72 V28 Q5 24 8 24 Z',
}

function ArtShape({ shape, color, outline = false }) {
  const id = useId()
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className="art-workshop__shape"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2=".85" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".65" />
          <stop offset=".42" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".28" />
        </linearGradient>
      </defs>
      <path
        d={outlines[shape]}
        fill={outline ? '#fff4d7' : color}
        stroke={outline ? '#ffeb9c' : '#57331e'}
        strokeWidth={outline ? 3 : 2}
        strokeDasharray={outline ? '6 5' : undefined}
        fillOpacity={outline ? 0.16 : 1}
      />
      {!outline && (
        <path
          d={outlines[shape]}
          fill={`url(#${id})`}
          stroke="#fff"
          strokeOpacity=".48"
          strokeWidth="1.4"
        />
      )}
    </svg>
  )
}

export default function ArtWorkshop({
  quest,
  quests,
  completedIds,
  onReview,
  onComplete,
  onValidate,
  pending,
}) {
  const activity = quest.activity
  const lesson = getArtLesson(activity)
  const target = lesson.options[activity.correctIndex]
  const [phase, setPhase] = useState('discover')
  const [tool, setTool] = useState(null)
  const [applied, setApplied] = useState(null)
  const [selected, setSelected] = useState(null)
  const [guided, setGuided] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [audioMessage, setAudioMessage] = useState('')
  const submitting = useRef(false)
  const collection = quests.filter((item) => item.stall === quest.stall)
  const count = collection.filter((item) =>
    completedIds.includes(item.id),
  ).length
  const locked = pending || completed
  const creating = phase === 'create' && !locked
  const painted = phase === 'discover' ? target : lesson.options[applied]
  const hint = getArtHint(activity, applied)

  useEffect(() => () => cancelSpeech(), [])

  function pronounce(value, automatic = false) {
    setAudioMessage(
      speakEnglish(value, automatic)
        ? ''
        : 'Engleski glas nije dostupan na ovom uređaju.',
    )
  }

  function reset() {
    if (locked || submitting.current) return
    setTool(null)
    setApplied(null)
    setSelected(null)
    setGuided(false)
    setFeedback('')
    setPhase('create')
  }

  function begin() {
    reset()
    pronounce(lesson.word)
  }

  function selectTool(index) {
    if (!creating || !isArtSelection(activity, index)) return
    setTool(index)
    setFeedback('')
    pronounce(lesson.options[index].word)
  }

  function apply(index) {
    if (!creating || !isArtSelection(activity, index)) return
    setTool(index)
    setApplied(index)
    setFeedback('')
  }

  async function check() {
    if (locked || submitting.current) return
    if (phase === 'create') {
      if (!isArtCreationCorrect(activity, applied)) {
        setFeedback('Pogledaj svoj rad i pokušaj ponovo.')
        return
      }
      setPhase('match')
      setGuided(false)
      setFeedback('Bravo! Pronađi engleski naziv.')
      return
    }
    if (!canCheckArt(activity, applied, selected)) return
    submitting.current = true
    try {
      const correct = await onValidate(
        selected,
        isActivityCorrect(activity, selected),
      )
      if (correct === null)
        setFeedback('Provjera nije uspjela. Pokušaj ponovo.')
      else if (!correct) setFeedback('Poslušaj riječi i pokušaj ponovo.')
      else {
        setCompleted(true)
        setGuided(false)
        setFeedback('Bravo! Novi rad je u galeriji!')
        pronounce(`Well done! ${lesson.word}.`, true)
      }
    } finally {
      submitting.current = false
    }
  }

  return (
    <section
      className="activity-scene word-workshop art-workshop"
      aria-label="Mijin atelje boja i oblika"
    >
      <div
        className={`word-workshop__stage ${completed ? 'is-celebrating' : ''}`}
      >
        <img
          className="word-workshop__background"
          src={background}
          alt=""
          draggable="false"
        />
        <div className="word-workshop__title">
          <h2>Moje boje i oblici</h2>
          <span>Mijin čarobni atelje</span>
        </div>
        <header className="word-workshop__instruction">
          <span className="word-workshop__eyebrow">
            Rad {quest.position}/10
          </span>
          <h2>
            {phase === 'discover'
              ? 'Otkrij novi pojam!'
              : phase === 'create'
                ? lesson.kind === 'color'
                  ? 'Oboji čarobni krug!'
                  : 'Postavi oblik u okvir!'
                : 'Pronađi riječ!'}
          </h2>
          <button
            type="button"
            className="word-workshop__listen"
            onClick={() => pronounce(lesson.word)}
          >
            ▶ Poslušaj naziv
          </button>
        </header>
        <button
          type="button"
          className={`art-workshop__canvas ${painted ? 'is-painted' : ''} ${creating && tool !== null ? 'is-ready' : ''}`}
          disabled={!creating}
          aria-label={
            lesson.kind === 'color'
              ? 'Oboji krug izabranom bojom'
              : 'Postavi izabrani oblik'
          }
          onClick={() => apply(tool)}
          onDragOver={(event) => {
            if (creating) event.preventDefault()
          }}
          onDrop={(event) => {
            event.preventDefault()
            const data = event.dataTransfer.getData('application/x-wok-art')
            if (/^[0-2]$/.test(data)) apply(Number(data))
          }}
        >
          <ArtShape
            shape={painted?.shape ?? target.shape}
            color={painted?.color ?? '#fff4d7'}
            outline={!painted}
          />
          {creating && tool !== null && (
            <span className="art-workshop__apply-label">
              {lesson.kind === 'color' ? 'Oboji' : 'Postavi'}
            </span>
          )}
        </button>
        <div className="art-workshop__label" aria-live="polite">
          <strong lang={phase === 'match' && !completed ? undefined : 'en'}>
            {phase === 'match' && !completed ? 'Kako se kaže?' : lesson.word}
          </strong>
          <span>
            {phase === 'discover' || completed
              ? lesson.translation
              : phase === 'create'
                ? 'Poslušaj i napravi svoj rad'
                : 'Izaberi englesku riječ'}
          </span>
        </div>
        <div className="art-workshop__palette">
          {phase === 'discover' ? (
            <p>Poslušaj naziv i pogledaj boju ili oblik.</p>
          ) : phase === 'create' ? (
            lesson.options.map((option, index) => (
              <button
                type="button"
                key={option.word}
                className={`art-workshop__tool ${tool === index ? 'is-selected' : ''} ${guided && hint === index ? 'is-hinted' : ''}`}
                disabled={locked}
                draggable={!locked}
                onDragStart={(event) => {
                  event.dataTransfer.setData(
                    'application/x-wok-art',
                    String(index),
                  )
                  event.dataTransfer.effectAllowed = 'copy'
                  selectTool(index)
                }}
                onClick={() => selectTool(index)}
                aria-pressed={tool === index}
                aria-label={option.word}
              >
                <ArtShape shape={option.shape} color={option.color} />
              </button>
            ))
          ) : (
            lesson.options.map((option, index) => (
              <button
                type="button"
                key={option.word}
                lang="en"
                className={`art-workshop__word ${selected === index ? 'is-selected' : ''} ${guided && index === activity.correctIndex ? 'is-hinted' : ''}`}
                disabled={locked}
                aria-pressed={selected === index}
                onClick={() => {
                  setSelected(index)
                  setFeedback('')
                  pronounce(option.word)
                }}
              >
                {option.word}
              </button>
            ))
          )}
        </div>
        <aside className="word-workshop__collection" aria-label="Naša galerija">
          <h3>
            Naša galerija <span>{count}/10</span>
          </h3>
          <div className="word-workshop__collection-grid">
            {collection.map((item) => {
              const earned = completedIds.includes(item.id)
              const entry = getArtLesson(item.activity)
              const example = entry.options[item.activity.correctIndex]
              return (
                <button
                  type="button"
                  key={item.id}
                  className={`word-workshop__collect ${earned ? 'is-earned' : ''} ${item.id === quest.id ? 'is-current' : ''}`}
                  disabled={!earned || item.id === quest.id || pending}
                  onClick={() => onReview(item.id)}
                  aria-label={
                    earned
                      ? `Ponovi ${entry.word}`
                      : `Zaključano: ${entry.word}`
                  }
                >
                  <span className="art-workshop__gallery-icon">
                    <ArtShape
                      shape={example.shape}
                      color={example.color}
                      outline={!earned}
                    />
                  </span>
                  <span lang="en">{entry.word}</span>
                </button>
              )
            })}
          </div>
        </aside>
        <div className="word-workshop__feedback" role="status">
          {feedback ||
            audioMessage ||
            (phase === 'create'
              ? guided
                ? hint === null
                  ? 'Odlično, provjeri rad!'
                  : 'Izaberi osvijetljeni oblik ili boju i klikni na kuglu.'
                : applied !== null
                  ? 'Provjeri svoj rad.'
                  : 'Izaberi sa palete, zatim klikni na kuglu.'
              : guided
                ? 'Poslušaj označenu riječ.'
                : '')}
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
                    (phase === 'create' ? applied === null : selected === null))
                }
                onClick={completed ? onComplete : check}
              >
                <GameIcon name="check" size="small" />
                {pending ? 'Provjera...' : completed ? 'Nastavi' : 'Provjeri'}
              </GameButton>
              <GameButton variant="secondary" disabled={locked} onClick={reset}>
                Ponovi
              </GameButton>
            </>
          )}
        </div>
        <div
          className="word-workshop__progress"
          aria-label={`Naučeno ${count} od 10 pojmova`}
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
