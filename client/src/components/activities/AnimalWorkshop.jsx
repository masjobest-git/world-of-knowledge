import { cancelSpeech } from '../../utils/gameAudio.js'
import { useEffect, useRef, useState } from 'react'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'
import { speakEnglish } from '../../utils/englishSpeech.js'
import { isActivityCorrect } from '../../utils/questProgress.js'
import {
  canCheckAnimal,
  getAnimalLesson,
  getAnimalPrompt,
  isAnimalFound,
  isAnimalSelection,
} from '../../utils/animalWorkshop.js'
import background from '../../assets/scenes/library/animals/animal-workshop.webp'
import dog from '../../assets/scenes/library/workshop/objects/dog.webp'
import cat from '../../assets/scenes/library/workshop/objects/cat.webp'
import fish from '../../assets/scenes/library/workshop/objects/fish.webp'
import './WordWorkshop.css'
import './AnimalWorkshop.css'

const portraits = {
  dog,
  cat,
  fish,
  ...Object.fromEntries(
    Object.entries(
      import.meta.glob('../../assets/scenes/library/animals/objects/*.webp', {
        eager: true,
        import: 'default',
      }),
    ).map(([path, url]) => [path.split('/').pop().replace('.webp', ''), url]),
  ),
}

export default function AnimalWorkshop({
  quest,
  quests,
  completedIds,
  onReview,
  onComplete,
  onValidate,
  pending,
}) {
  const activity = quest.activity
  const { target, options } = getAnimalLesson(activity)
  const [phase, setPhase] = useState('discover')
  const [found, setFound] = useState(null)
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
  const visible = phase === 'find' ? options[found] : target
  const prompt = completed ? 'Well done!' : getAnimalPrompt(activity, phase)
  const message =
    feedback ||
    audioMessage ||
    (guided
      ? phase === 'find'
        ? `Pronađi: ${target.translation}.`
        : 'Poslušaj označenu riječ.'
      : '')

  useEffect(() => () => cancelSpeech(), [])

  function pronounce(value, automatic = false) {
    setAudioMessage(
      speakEnglish(value, automatic)
        ? ''
        : 'Engleski glas nije dostupan. Pročitaj uputstvo.',
    )
  }

  function reset() {
    if (locked || submitting.current) return
    setFound(null)
    setSelected(null)
    setGuided(false)
    setFeedback('')
    setAudioMessage('')
    setPhase('find')
  }

  function begin() {
    reset()
    pronounce(getAnimalPrompt(activity, 'find'))
  }

  function choose(index) {
    if (locked || submitting.current || !isAnimalSelection(activity, index))
      return
    setFeedback('')
    if (phase === 'find') setFound(index)
    if (phase === 'match') {
      setSelected(index)
      pronounce(options[index].word)
    }
  }

  async function check() {
    if (locked || submitting.current) return
    if (phase === 'find') {
      if (!isAnimalFound(activity, found)) {
        setFeedback('Try again! Poslušaj uputstvo ponovo.')
        return
      }
      setPhase('match')
      setGuided(false)
      setFeedback('Great! Pronađi engleski naziv.')
      pronounce(getAnimalPrompt(activity, 'match'))
      return
    }
    if (phase !== 'match' || !canCheckAnimal(activity, found, selected)) return
    submitting.current = true
    try {
      const correct = await onValidate(
        selected,
        isActivityCorrect(activity, selected),
      )
      if (correct === null)
        setFeedback('Provjera nije uspjela. Pokušaj ponovo.')
      else if (!correct) setFeedback('Try again! Poslušaj ponuđene riječi.')
      else {
        setCompleted(true)
        setGuided(false)
        setFeedback('')
        pronounce(`Well done! ${target.word}.`, true)
      }
    } finally {
      submitting.current = false
    }
  }

  return (
    <section
      className="activity-scene word-workshop animal-workshop"
      aria-label="Vukov čarobni svijet životinja"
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
          <h2 lang="en">The Animal World</h2>
          <span>Vukov čarobni prozor</span>
        </div>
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
        <div className="animal-workshop__portal" aria-live="polite">
          {visible ? (
            <img
              key={visible.word}
              src={portraits[visible.word]}
              alt={visible.translation}
              className="animal-workshop__animal"
              draggable="false"
            />
          ) : (
            <span className="animal-workshop__mystery" aria-hidden="true">
              ?
            </span>
          )}
        </div>
        <div className="animal-workshop__label">
          <strong lang="en">
            {phase === 'discover' || completed
              ? target.word
              : phase === 'find'
                ? `Find the ${target.word}!`
                : 'What is it?'}
          </strong>
          <span role="status">
            {message ||
              (phase === 'discover' || completed
                ? target.translation
                : phase === 'find'
                  ? 'Izaberi životinju'
                  : 'Izaberi engleski naziv')}
          </span>
        </div>
        <div className="animal-workshop__tray">
          {phase === 'discover' ? (
            <button
              type="button"
              className="animal-workshop__word"
              lang="en"
              onClick={() => pronounce(target.word)}
            >
              ▶ {target.word}
            </button>
          ) : (
            options.map((option, index) => (
              <button
                type="button"
                key={option.word}
                className={`animal-workshop__choice ${phase === 'match' ? 'animal-workshop__word' : ''} ${(phase === 'find' ? found : selected) === index ? 'is-selected' : ''} ${guided && index === activity.correctIndex ? 'is-hinted' : ''}`}
                disabled={locked}
                onClick={() => choose(index)}
                aria-pressed={(phase === 'find' ? found : selected) === index}
                aria-label={phase === 'find' ? option.translation : option.word}
                lang={phase === 'match' ? 'en' : undefined}
              >
                {phase === 'find' ? (
                  <img src={portraits[option.word]} alt="" draggable="false" />
                ) : (
                  option.word
                )}
              </button>
            ))
          )}
        </div>
        <aside
          className="word-workshop__collection"
          aria-label="Dnevnik životinja"
        >
          <h3 lang="en">
            Our Animals <span>{count}/10</span>
          </h3>
          <div className="word-workshop__collection-grid">
            {collection.map((item) => {
              const earned = completedIds.includes(item.id)
              const animal = getAnimalLesson(item.activity).target
              return (
                <button
                  type="button"
                  key={item.id}
                  className={`word-workshop__collect ${earned ? 'is-earned' : ''} ${item.id === quest.id ? 'is-current' : ''}`}
                  disabled={!earned || item.id === quest.id || pending}
                  onClick={() => onReview(item.id)}
                  aria-label={
                    earned
                      ? `Ponovi ${animal.word}`
                      : `Neotkrivena životinja: ${animal.word}`
                  }
                >
                  <span className="animal-workshop__mark" aria-hidden="true">
                    {earned ? <GameIcon name="check" size="small" /> : null}
                  </span>
                  <span lang="en">{animal.word}</span>
                </button>
              )
            })}
          </div>
        </aside>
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
                    (phase === 'find' ? found === null : selected === null))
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
          aria-label={`Otkriveno ${count} od 10 životinja`}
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
