import { cancelSpeech } from '../../utils/gameAudio.js'
import { useEffect, useRef, useState } from 'react'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'
import { speakEnglish } from '../../utils/englishSpeech.js'
import { isActivityCorrect } from '../../utils/questProgress.js'
import {
  canCheckNumber,
  canMoveBead,
  getBeadRows,
  getBeadTotal,
  getNumberLesson,
  moveNumberBead,
} from '../../utils/numberWorkshop.js'
import background from '../../assets/scenes/library/numbers/number-workshop.webp'
import './WordWorkshop.css'
import './NumberWorkshop.css'

export default function NumberWorkshop({
  quest,
  quests,
  completedIds,
  onReview,
  onComplete,
  onValidate,
  pending,
}) {
  const lesson = getNumberLesson(quest.activity)
  const [phase, setPhase] = useState('discover')
  const [rows, setRows] = useState([0, 0])
  const [selected, setSelected] = useState(null)
  const [guided, setGuided] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [audioMessage, setAudioMessage] = useState('')
  const submitting = useRef(false)
  const visibleRows = phase === 'discover' ? getBeadRows(lesson.target) : rows
  const total = getBeadTotal(visibleRows)
  const collection = quests.filter((item) => item.stall === quest.stall)
  const count = collection.filter((item) =>
    completedIds.includes(item.id),
  ).length
  const locked = pending || completed
  const canCount = phase === 'count' && !locked

  useEffect(() => () => cancelSpeech(), [])

  function pronounce(value, automatic = false) {
    setAudioMessage(
      speakEnglish(value, automatic)
        ? ''
        : 'Engleski glas nije dostupan na ovom uređaju.',
    )
  }

  function begin() {
    setRows([0, 0])
    setSelected(null)
    setGuided(false)
    setFeedback('')
    setPhase('count')
    pronounce(lesson.word)
  }

  function move(row, delta) {
    if (!canCount) return
    setRows((previous) =>
      moveNumberBead(previous, row, delta, lesson.target, guided),
    )
    setFeedback('')
  }

  function reset() {
    if (locked) return
    setRows([0, 0])
    setSelected(null)
    setGuided(false)
    setFeedback('')
    setPhase('count')
  }

  async function check() {
    if (locked || submitting.current) return
    if (phase === 'count') {
      if (total !== lesson.target) {
        setFeedback(
          total < lesson.target
            ? 'Dodaj još perlica.'
            : 'Vrati nekoliko perlica.',
        )
        return
      }
      setPhase('match')
      setGuided(false)
      setFeedback('Bravo! Pronađi engleski naziv.')
      pronounce(lesson.word)
      return
    }
    if (!canCheckNumber(rows, lesson.target, selected)) return
    submitting.current = true
    try {
      const correct = await onValidate(
        selected,
        isActivityCorrect(quest.activity, selected),
      )
      if (correct === null)
        setFeedback('Provjera nije uspjela. Pokušaj ponovo.')
      else if (!correct)
        setFeedback('Poslušaj ponuđene riječi i pokušaj ponovo.')
      else {
        setCompleted(true)
        setGuided(false)
        setFeedback('Bravo! Naučio si novi broj!')
        pronounce(`Well done! ${lesson.word}.`, true)
      }
    } finally {
      submitting.current = false
    }
  }

  return (
    <section
      className="activity-scene word-workshop number-workshop"
      aria-label="Anina čarobna računaljka"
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
          <h2>Moji prvi engleski brojevi</h2>
          <span>Anina čarobna računaljka</span>
        </div>
        <header className="word-workshop__instruction">
          <span className="word-workshop__eyebrow">
            Broj {quest.position}/10
          </span>
          <h2>
            {phase === 'discover'
              ? 'Upoznaj novi broj!'
              : phase === 'count'
                ? 'Pomjeri perlice!'
                : 'Pronađi riječ!'}
          </h2>
          <button
            type="button"
            className="word-workshop__listen"
            onClick={() => pronounce(lesson.word)}
          >
            ▶ Poslušaj broj
          </button>
        </header>
        <div className="number-workshop__display" aria-live="polite">
          <span className="number-workshop__digit">
            {phase === 'count' ? total : lesson.target}
          </span>
          <strong lang="en">
            {phase === 'match' && !completed ? '?' : lesson.word}
          </strong>
          <small>
            {phase === 'count'
              ? 'Pomjeri perlice ulijevo'
              : phase === 'match'
                ? 'Kako se kaže na engleskom?'
                : 'Poslušaj i prebroj perlice'}
          </small>
        </div>
        <div
          className="number-workshop__abacus"
          role="group"
          aria-label="Računaljka sa deset perlica"
        >
          {visibleRows.map((moved, row) => (
            <div className="number-workshop__rod" key={row}>
              {Array.from({ length: 5 }, (_, index) => {
                const active = index < moved
                const frontier = active ? index === moved - 1 : index === moved
                const delta = active ? -1 : 1
                const enabled =
                  canCount &&
                  frontier &&
                  canMoveBead(rows, row, delta, lesson.target, guided)
                const hint = guided && enabled
                return (
                  <button
                    key={index}
                    type="button"
                    className={`number-workshop__bead ${active ? 'is-counted' : ''} ${hint ? 'is-hinted' : ''}`}
                    style={{
                      '--bead-position': `${active ? 1 + index * 12 : 39 + index * 12}%`,
                    }}
                    disabled={!enabled}
                    onClick={() => move(row, delta)}
                    aria-label={`${active ? 'Vrati' : 'Dodaj'} perlicu, red ${row + 1}, ${index + 1}`}
                  />
                )
              })}
            </div>
          ))}
        </div>
        <div className="number-workshop__practice">
          {phase === 'match' ? (
            <div
              className="number-workshop__choices"
              role="group"
              aria-label="Engleski nazivi brojeva"
            >
              {lesson.options.map((word, index) => (
                <div key={word} className="number-workshop__option">
                  <button
                    type="button"
                    lang="en"
                    className={`number-workshop__word ${selected === index ? 'is-selected' : ''} ${guided && index === quest.activity.correctIndex ? 'is-hinted' : ''}`}
                    disabled={locked}
                    aria-pressed={selected === index}
                    onClick={() => {
                      setSelected(index)
                      setFeedback('')
                      pronounce(word)
                    }}
                  >
                    {word}
                  </button>
                  <button
                    type="button"
                    className="number-workshop__audio"
                    aria-label={`Poslušaj ${word}`}
                    onClick={() => pronounce(word)}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M3 9h4l6-5v16l-6-5H3z" fill="currentColor" />
                      <path
                        d="M16 8q5 4 0 8m3-11q7 7 0 14"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p>
              {phase === 'discover'
                ? 'Pogledaj broj i poslušaj kako se izgovara.'
                : `Prebroj perlice: ${total}`}
            </p>
          )}
        </div>
        <aside
          className="word-workshop__collection"
          aria-label="Naučeni brojevi"
        >
          <h3>
            Naši brojevi <span>{count}/10</span>
          </h3>
          <div className="word-workshop__collection-grid">
            {collection.map((item) => {
              const earned = completedIds.includes(item.id)
              const number = getNumberLesson(item.activity)
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`word-workshop__collect ${earned ? 'is-earned' : ''} ${item.id === quest.id ? 'is-current' : ''}`}
                  disabled={!earned || item.id === quest.id || pending}
                  onClick={() => onReview(item.id)}
                  aria-label={
                    earned
                      ? `Ponovi ${number.word}`
                      : `Zaključani broj ${number.target}`
                  }
                >
                  <span lang="en">
                    {earned ? '✓ ' : ''}
                    {number.target} – {number.word}
                  </span>
                </button>
              )
            })}
          </div>
        </aside>
        <div className="word-workshop__feedback" role="status">
          {feedback ||
            audioMessage ||
            (guided
              ? phase === 'count'
                ? total === lesson.target
                  ? 'Odlično, provjeri broj!'
                  : total < lesson.target
                    ? 'Klikni na osvijetljenu perlicu da je dodaš.'
                    : 'Vrati osvijetljenu perlicu.'
                : 'Poslušaj označenu riječ.'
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
                  (phase === 'match' && !completed && selected === null)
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
          aria-label={`Naučeno ${count} od 10 brojeva`}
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
