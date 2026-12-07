import { cancelSpeech } from '../../utils/gameAudio.js'
import { useEffect, useRef, useState } from 'react'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'
import { speakEnglish } from '../../utils/englishSpeech.js'
import {
  getSentenceLesson,
  getBuiltAnswer,
  getSentenceHint,
} from '../../utils/sentenceWorkshop.js'
import { isActivityCorrect } from '../../utils/questProgress.js'
import background from '../../assets/scenes/library/sentences/sentence-workshop.webp'
import sara from '../../assets/characters/npc/sara.webp'
import danilo from '../../assets/characters/npc/danilo.webp'
import book from '../../assets/scenes/library/objects/items/book.webp'
import bed from '../../assets/scenes/library/objects/items/bed.webp'
import cat from '../../assets/scenes/library/workshop/objects/cat.webp'
import apple from '../../assets/scenes/library/workshop/objects/apple.webp'
import './WordWorkshop.css'
import './SentenceWorkshop.css'

const pictures = {
  friends: [sara, danilo],
  morning: [sara, danilo],
  book: [sara, book],
  happy: [sara],
  cat: [cat],
  apple: [apple],
  night: [sara, bed],
}

function displayWord(word, index) {
  return word === 'i'
    ? 'I'
    : index === 0
      ? word[0].toUpperCase() + word.slice(1)
      : word
}

function SentenceLesson({ quest, onComplete, onValidate, pending }) {
  const lesson = getSentenceLesson(quest)
  const [phase, setPhase] = useState('discover')
  const [selected, setSelected] = useState([])
  const [hint, setHint] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [audioMessage, setAudioMessage] = useState('')
  const [completed, setCompleted] = useState(false)
  const submitting = useRef(false)
  const locked = pending || completed
  const discover = phase === 'discover'
  const instruction = completed
    ? 'Well done!'
    : discover
      ? 'Listen and learn!'
      : 'Build the sentence!'

  useEffect(() => () => cancelSpeech(), [])

  function pronounce(text, automatic = false) {
    setAudioMessage(
      speakEnglish(text, automatic)
        ? ''
        : 'Engleski glas nije dostupan. Pročitaj tekst.',
    )
  }

  function begin() {
    if (locked || submitting.current) return
    setPhase('build')
    setSelected([])
    setHint(null)
    setFeedback('')
    pronounce('Build the sentence!')
  }

  function choose(id) {
    if (
      locked ||
      submitting.current ||
      selected.includes(id) ||
      selected.length === lesson.words.length
    )
      return
    setSelected((previous) =>
      previous.includes(id) || previous.length >= lesson.words.length
        ? previous
        : [...previous, id],
    )
    setHint(null)
    setFeedback('')
    pronounce(lesson.pool.find((tile) => tile.id === id).word)
  }

  function remove(index) {
    if (locked || submitting.current) return
    setSelected((previous) =>
      previous.filter((_, position) => position !== index),
    )
    setHint(null)
    setFeedback('')
  }

  function help() {
    if (locked || submitting.current) return
    const { prefix, nextId } = getSentenceHint(lesson, selected)
    setSelected(prefix)
    setHint(nextId)
    setFeedback(
      nextId === null
        ? 'Odlično! Provjeri rečenicu.'
        : 'Izaberi označenu riječ.',
    )
  }

  async function check() {
    if (locked || submitting.current) return
    const answer = getBuiltAnswer(lesson, selected)
    if (answer < 0) {
      setFeedback('Try again! Dodirni riječ na tabli da je vratiš.')
      return
    }
    submitting.current = true
    try {
      const correct = await onValidate(
        answer,
        isActivityCorrect(quest.activity, answer),
      )
      if (correct === null)
        setFeedback('Provjera nije uspjela. Pokušaj ponovo.')
      else if (!correct)
        setFeedback('Try again! Promijeni riječi ili njihov redosljed.')
      else {
        setCompleted(true)
        setHint(null)
        setFeedback('Well done! Rečenica je u našoj zbirci.')
        pronounce(`Well done! ${lesson.target}`, true)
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
        <h2 lang="en">{instruction}</h2>
        <button
          type="button"
          className="word-workshop__listen"
          onClick={() =>
            pronounce(discover || completed ? lesson.target : instruction)
          }
        >
          ▶ Poslušaj
        </button>
      </header>
      <div
        className={`sentence-workshop__theatre sentence-workshop__theatre--${lesson.picture}`}
      >
        <div className="sentence-workshop__cue">
          <span>{lesson.cue}</span>
          <strong>{lesson.translation}</strong>
        </div>
        <div className="sentence-workshop__actors" aria-hidden="true">
          {pictures[lesson.picture].map((image) => (
            <img key={image} src={image} alt="" draggable="false" />
          ))}
        </div>
      </div>
      <div
        className="sentence-workshop__rack"
        lang="en"
        aria-label="Sastavljena rečenica"
      >
        {discover || completed ? (
          <button
            type="button"
            className="sentence-workshop__example"
            onClick={() => pronounce(lesson.target)}
          >
            ▶ {lesson.target}
          </button>
        ) : (
          lesson.words.map((_, index) => {
            const id = selected[index]
            const tile = lesson.pool.find((item) => item.id === id)
            return (
              <button
                type="button"
                key={index}
                className={`sentence-workshop__slot ${tile ? 'is-filled' : ''}`}
                disabled={locked || !tile}
                aria-label={
                  tile ? `Vrati ${tile.word}` : `Prazno mjesto ${index + 1}`
                }
                onClick={() => remove(index)}
              >
                {tile ? displayWord(tile.word, index) : index + 1}
              </button>
            )
          })
        )}
      </div>
      <div className="sentence-workshop__tray">
        {discover ? (
          <p>Poslušaj rečenicu i zapamti njeno značenje.</p>
        ) : completed ? (
          <p lang="en">Excellent!</p>
        ) : (
          lesson.pool.map(({ id, word }) => (
            <button
              type="button"
              key={id}
              lang="en"
              className={`sentence-workshop__tile ${selected.includes(id) ? 'is-used' : ''} ${hint === id ? 'is-hinted' : ''}`}
              disabled={
                locked ||
                selected.includes(id) ||
                selected.length === lesson.words.length
              }
              onClick={() => choose(id)}
            >
              {displayWord(word, -1)}
            </button>
          ))
        )}
      </div>
      <div className="sentence-workshop__feedback" role="status">
        {feedback ||
          audioMessage ||
          (!discover && !completed
            ? 'Dodirni riječi pravilnim redosljedom.'
            : '')}
      </div>
      <div className="word-workshop__actions">
        {discover ? (
          <GameButton variant="success" onClick={begin}>
            Hajde da probamo <GameIcon name="check" size="small" />
          </GameButton>
        ) : (
          <>
            <GameButton variant="secondary" disabled={locked} onClick={help}>
              Pomoć
            </GameButton>
            <GameButton
              variant="success"
              disabled={
                pending ||
                (!completed && selected.length !== lesson.words.length)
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

export default function SentenceWorkshop({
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
      className="activity-scene word-workshop sentence-workshop"
      aria-label="Sarino čarobno pozorište"
    >
      <div className="word-workshop__stage">
        <img
          className="word-workshop__background"
          src={background}
          alt=""
          draggable="false"
        />
        <div className="word-workshop__title">
          <h2 lang="en">Simple Sentences</h2>
          <span>Sarino čarobno pozorište</span>
        </div>
        <SentenceLesson
          key={quest.id}
          quest={quest}
          onComplete={onComplete}
          onValidate={onValidate}
          pending={pending}
        />
        <aside
          className="word-workshop__collection"
          aria-label="Zbirka rečenica"
        >
          <h3 lang="en">
            Our Sentences <span>{count}/10</span>
          </h3>
          <div className="word-workshop__collection-grid">
            {collection.map((item) => {
              const earned = completedIds.includes(item.id)
              const lesson = getSentenceLesson(item)
              return (
                <button
                  type="button"
                  key={item.id}
                  className={`word-workshop__collect ${earned ? 'is-earned' : ''} ${item.id === quest.id ? 'is-current' : ''}`}
                  disabled={!earned || item.id === quest.id || pending}
                  onClick={() => onReview(item.id)}
                  aria-label={`Ponovi: ${lesson.label}`}
                >
                  {earned ? (
                    <GameIcon name="check" size="small" />
                  ) : (
                    <span
                      className="word-workshop__collect-letter"
                      aria-hidden="true"
                    />
                  )}
                  <span lang={earned ? 'en' : undefined}>
                    {earned ? lesson.target : lesson.label}
                  </span>
                </button>
              )
            })}
          </div>
        </aside>
        <div
          className="word-workshop__progress"
          aria-label={`Završeno ${count} od 10 misija`}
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
