import { cancelSpeech } from '../../utils/gameAudio.js'
import { useEffect, useRef, useState } from 'react'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'
import { speakEnglish } from '../../utils/englishSpeech.js'
import {
  addSpellingTile,
  composeSpelling,
  getSpellingSlots,
  nextSpellingHint,
} from '../../utils/spelling.js'
import { isActivityCorrect } from '../../utils/questProgress.js'
import background from '../../assets/scenes/library/workshop/workshop.webp'
import './WordWorkshop.css'

const pictures = import.meta.glob(
  '../../assets/scenes/library/workshop/objects/*.webp',
  { eager: true, import: 'default' },
)

function WordPicture({ activity, className = '' }) {
  return (
    <img
      className={className}
      src={
        pictures[
          `../../assets/scenes/library/workshop/objects/${activity.picture}.webp`
        ]
      }
      alt={activity.translation}
      draggable="false"
    />
  )
}

export default function WordWorkshop({
  quest,
  quests,
  completedIds,
  onReview,
  onComplete,
  onValidate,
  pending,
}) {
  const { activity } = quest
  const { word, translation, tiles } = activity
  const [phase, setPhase] = useState('discover')
  const [selected, setSelected] = useState([])
  const [guided, setGuided] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [audioMessage, setAudioMessage] = useState('')
  const [completed, setCompleted] = useState(false)
  const submitting = useRef(false)
  const slots = getSpellingSlots(word)
  const limit =
    phase === 'initial' ? 1 : slots.filter((index) => index !== null).length
  const target = phase === 'initial' ? word[0] : word
  const answer = composeSpelling(target, tiles, selected)
  const hint = guided
    ? nextSpellingHint(target, tiles, selected)
    : { add: -1, remove: -1 }
  const locked = pending || completed
  const collection = quests.filter((item) => item.activity.type === 'spelling')
  const count = collection.filter((item) =>
    completedIds.includes(item.id),
  ).length

  useEffect(() => () => cancelSpeech(), [])

  function pronounce(value, automatic = false) {
    setAudioMessage(
      speakEnglish(value.toLowerCase(), automatic)
        ? ''
        : 'Engleski glas nije dostupan na ovom uređaju.',
    )
  }

  function reset() {
    setSelected([])
    setGuided(false)
    setFeedback('')
  }

  function begin() {
    setPhase('initial')
    reset()
    pronounce(word)
  }

  function selectTile(index) {
    if (locked || phase === 'discover') return
    setSelected((previous) => addSpellingTile(tiles, previous, index, limit))
    setFeedback('')
    pronounce(tiles[index])
  }

  function removeTile(index) {
    if (locked) return
    setSelected((previous) =>
      previous.filter((_, position) => position !== index),
    )
    setFeedback('')
  }

  async function check() {
    if (locked || submitting.current || answer === null) return
    if (phase === 'initial') {
      if (answer !== word[0]) {
        setFeedback('Poslušaj riječ i pokušaj ponovo.')
        return
      }
      setPhase('build')
      reset()
      pronounce(word)
      return
    }
    submitting.current = true
    try {
      const correct = await onValidate(
        answer,
        isActivityCorrect(activity, answer),
      )
      if (correct === null) {
        setFeedback('Provjera nije uspjela. Pokušaj ponovo.')
      } else if (!correct) {
        setFeedback('Još malo! Pritisni slovo na stalku da ga vratiš.')
      } else {
        setCompleted(true)
        setGuided(false)
        setFeedback('Bravo! Riječ je u tvojoj kolekciji!')
        pronounce(`Well done! ${word}.`, true)
      }
    } finally {
      submitting.current = false
    }
  }

  return (
    <section
      className="activity-scene word-workshop"
      aria-label="Lukina radionica riječi"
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
          <h2>Moje prve engleske riječi</h2>
          <span>Lukina radionica</span>
        </div>
        <header className="word-workshop__instruction">
          <span className="word-workshop__eyebrow">
            Riječ {quest.position}/10
          </span>
          <h2>
            {phase === 'discover'
              ? 'Otkrij novu riječ!'
              : phase === 'initial'
                ? 'Pronađi početno slovo!'
                : 'Sastavi cijelu riječ!'}
          </h2>
          <button
            type="button"
            className="word-workshop__listen"
            onClick={() => pronounce(word)}
            aria-label={`Poslušaj ${word}`}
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
            </svg>{' '}
            Poslušaj riječ
          </button>
        </header>
        <div className="word-workshop__object">
          <div className="word-workshop__glow" aria-hidden="true" />
          <WordPicture
            activity={activity}
            className="word-workshop__object-image"
          />
          <div className="word-workshop__meaning">
            <strong>{translation}</strong>
            {phase === 'discover' && <span lang="en">{word}</span>}
          </div>
        </div>
        <div
          className="word-workshop__rack"
          aria-label="Stalak za slova"
          lang="en"
        >
          {phase === 'discover'
            ? [...word].map((letter, index) =>
                letter === ' ' ? (
                  <span key={index} className="word-workshop__space" />
                ) : (
                  <button
                    key={index}
                    className="word-workshop__tile is-model"
                    type="button"
                    onClick={() => pronounce(letter)}
                    aria-label={`Poslušaj slovo ${letter}`}
                  >
                    {letter}
                  </button>
                ),
              )
            : getSpellingSlots(target).map((position, index) =>
                position === null ? (
                  <span key={index} className="word-workshop__space" />
                ) : (
                  <button
                    key={index}
                    type="button"
                    disabled={locked || selected[position] === undefined}
                    className={`word-workshop__slot ${selected[position] !== undefined ? 'is-filled' : ''} ${hint.remove === position ? 'is-hinted' : ''}`}
                    onClick={() => removeTile(position)}
                    aria-label={
                      selected[position] === undefined
                        ? `Prazno mjesto ${position + 1}`
                        : `Vrati slovo ${tiles[selected[position]]}`
                    }
                  >
                    {selected[position] === undefined
                      ? '·'
                      : tiles[selected[position]]}
                  </button>
                ),
              )}
        </div>
        <div
          className="word-workshop__tray"
          role="group"
          aria-label="Slovne pločice"
        >
          {phase === 'discover' ? (
            <p>Pogledaj predmet. Poslušaj riječ i slova.</p>
          ) : (
            tiles.map((letter, index) => (
              <button
                key={index}
                type="button"
                lang="en"
                className={`word-workshop__tile ${selected.includes(index) ? 'is-used' : ''} ${hint.add === index ? 'is-hinted' : ''}`}
                disabled={
                  locked || selected.includes(index) || selected.length >= limit
                }
                onClick={() => selectTile(index)}
                aria-label={`Dodaj slovo ${letter}`}
              >
                {letter}
              </button>
            ))
          )}
        </div>
        <aside
          className="word-workshop__collection"
          aria-label="Kolekcija riječi"
        >
          <h3>
            Naš rječnik <span>{count}/10</span>
          </h3>
          <div className="word-workshop__collection-grid">
            {collection.map((item) => {
              const earned = completedIds.includes(item.id)
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`word-workshop__collect ${earned ? 'is-earned' : ''} ${item.id === quest.id ? 'is-current' : ''} ${completed && item.id === quest.id ? 'is-new' : ''}`}
                  disabled={!earned || item.id === quest.id || pending}
                  onClick={() => onReview(item.id)}
                  aria-label={
                    earned
                      ? `Ponovi ${item.activity.word}`
                      : `Zaključana riječ ${item.position}`
                  }
                >
                  {earned ? (
                    <WordPicture activity={item.activity} />
                  ) : (
                    <span className="word-workshop__collect-letter">
                      {item.activity.word[0]}
                    </span>
                  )}
                  <span lang="en">
                    {item.activity.word[0]} –{' '}
                    {item.activity.word.charAt(0) +
                      item.activity.word.slice(1).toLowerCase()}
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
              ? hint.remove >= 0
                ? 'Vrati označeno slovo sa stalka.'
                : 'Potraži osvijetljeno slovo.'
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
                disabled={pending || (!completed && answer === null)}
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
          aria-label={`Naučeno ${count} od 10 riječi`}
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
