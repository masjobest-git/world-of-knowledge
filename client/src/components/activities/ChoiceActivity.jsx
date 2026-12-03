import { cancelSpeech } from '../../utils/gameAudio.js'
import { useEffect, useState } from 'react'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'
import { isActivityCorrect } from '../../utils/questProgress.js'
import { speakEnglish } from '../../utils/englishSpeech.js'
import {
  getSentenceAnswer,
  getWordTiles,
  isSentenceBuilder,
  numberValue,
  sentenceWords,
} from '../../utils/libraryPractice.js'
import './ChoiceActivity.css'

const HINTS = {
  alphabet: 'Pogledaj slova i poslušaj njihov izgovor.',
  numbers: 'Prebroj perlice. Poslušaj engleski naziv broja.',
  'colors-shapes': 'Pogledaj boju ili oblik i poslušaj riječ na engleskom.',
  animals: 'Pogledaj životinju i poslušaj ponuđene riječi.',
  'everyday-objects': 'Pogledaj predmet i poslušaj ponuđene riječi.',
  'simple-sentences': 'Poslušaj riječi i razmisli šta rečenica znači.',
}
const VISUALS = {
  cat: '🐱',
  dog: '🐶',
  bird: '🐦',
  fish: '🐟',
  rabbit: '🐰',
  horse: '🐴',
  cow: '🐮',
  bear: '🐻',
  frog: '🐸',
  duck: '🦆',
  sheep: '🐑',
  book: '📕',
  pen: '🖊️',
  bag: '🎒',
  pencil: '✏️',
  chair: '🪑',
  door: '🚪',
  window: '🪟',
  bed: '🛏️',
  cup: '☕',
  ball: '⚽',
  table: 'table',
}
const COLORS = ['red', 'blue', 'green', 'yellow', 'white', 'black', 'pink']
const SHAPES = ['circle', 'square', 'triangle', 'rectangle']

function Picture({ value }) {
  if (COLORS.includes(value))
    return (
      <span
        className={`choice-activity__swatch choice-activity__swatch--${value}`}
        aria-hidden="true"
      />
    )
  if (SHAPES.includes(value))
    return (
      <span
        className={`choice-activity__shape choice-activity__shape--${value}`}
        aria-hidden="true"
      />
    )
  if (value === 'table')
    return (
      <svg viewBox="0 0 100 75" aria-hidden="true">
        <rect
          x="5"
          y="12"
          width="90"
          height="15"
          rx="5"
          fill="#bb7938"
          stroke="#704321"
          strokeWidth="3"
        />
        <path
          d="M15 27V68H25V27M75 27V68H85V27"
          fill="#8a512b"
          stroke="#704321"
          strokeWidth="2"
        />
      </svg>
    )
  return (
    <span className="choice-activity__picture" aria-hidden="true">
      {VISUALS[value]}
    </span>
  )
}

export default function ChoiceActivity({
  activity,
  onComplete,
  onValidate,
  pending,
}) {
  const [selected, setSelected] = useState(null)
  const [words, setWords] = useState([])
  const [beads, setBeads] = useState(0)
  const [completed, setCompleted] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [showHelp, setShowHelp] = useState(false)
  const [audioMessage, setAudioMessage] = useState('')
  const { options, topic, correctIndex } = activity
  const builder = isSentenceBuilder(activity)
  const tiles = builder ? getWordTiles(options) : []
  const answer = builder
    ? getSentenceAnswer(
        options,
        words.map((i) => tiles[i]),
      )
    : selected
  const numeric = topic === 'numbers'
  const numericChoices =
    numeric && options.every((option) => /^\d+$/.test(option))
  const target = options[correctIndex]
  const beadCount = numericChoices
    ? Math.max(...options.map(numberValue))
    : numeric
      ? numberValue(target)
      : 0
  const illustrated = ['animals', 'everyday-objects', 'colors-shapes'].includes(
    topic,
  )
  const locked = pending || completed

  useEffect(() => () => cancelSpeech(), [])

  function pronounce(value, automatic = false) {
    setAudioMessage(
      speakEnglish(value, automatic)
        ? ''
        : 'Engleski glas nije dostupan na ovom uređaju.',
    )
  }

  function choose(index) {
    setSelected(index)
    setFeedback('')
    if (numericChoices) setBeads(numberValue(options[index]))
  }

  function countBeads(count) {
    setBeads(count)
    setFeedback('')
    if (numericChoices) {
      const index = options.findIndex((option) => numberValue(option) === count)
      setSelected(index === -1 ? null : index)
    }
  }

  function reset() {
    setSelected(null)
    setWords([])
    setBeads(0)
    setShowHelp(false)
    setFeedback('')
    setAudioMessage('')
  }

  async function checkAnswer() {
    if (locked || answer === null) return
    if (answer === -1) {
      setFeedback('Još malo! Složi riječi u cijelu rečenicu.')
      return
    }
    const correct = await onValidate(
      answer,
      isActivityCorrect(activity, answer),
    )
    if (correct === null) {
      setFeedback('Provjera nije uspjela. Pokušaj ponovo.')
      return
    }
    if (!correct) {
      setFeedback('Pokušaj ponovo. Poslušaj riječi i razmisli.')
      return
    }
    setCompleted(true)
    setShowHelp(false)
    setFeedback(`Bravo! ${options[answer]}`)
    pronounce(`Well done! ${options[answer]}`, true)
  }

  return (
    <section className={`choice-activity choice-activity--${topic}`}>
      <h2>
        {builder
          ? 'Složi rečenicu'
          : numeric
            ? 'Broji i poslušaj'
            : illustrated
              ? 'Poveži sliku i riječ'
              : topic === 'alphabet'
                ? 'Odaberi slovnu pločicu'
                : 'Dopuni ili izaberi odgovor'}
      </h2>
      {illustrated && (
        <div className="choice-activity__display">
          <Picture value={target} />
        </div>
      )}
      {topic === 'alphabet' && (
        <div className="choice-activity__letter" aria-live="polite">
          {selected === null ? '?' : options[selected]}
        </div>
      )}
      {numeric && (
        <div className="choice-activity__abacus">
          <div
            className="choice-activity__beads"
            role="group"
            aria-label="Perlice za brojanje"
          >
            {Array.from({ length: beadCount }, (_, i) => (
              <button
                key={i}
                type="button"
                disabled={locked}
                className={i < beads ? 'is-counted' : ''}
                aria-pressed={i < beads}
                aria-label={`Prebroj ${i + 1}`}
                onClick={() => countBeads(i + 1)}
              >
                {i < beads ? i + 1 : '●'}
              </button>
            ))}
          </div>
          <span>{beads} perlica</span>
          <GameButton
            size="small"
            variant="secondary"
            disabled={locked || beads === 0}
            onClick={() => pronounce(String(beads))}
          >
            Poslušaj broj
          </GameButton>
        </div>
      )}
      {builder ? (
        <div className="choice-activity__builder">
          <div
            className="choice-activity__sentence"
            aria-label="Tvoja rečenica"
          >
            {words.length === 0 ? (
              <span>Dodaj riječi ovdje</span>
            ) : (
              words.map((index, i) => (
                <button
                  type="button"
                  key={index}
                  disabled={locked}
                  onClick={() => {
                    setWords((previous) =>
                      previous.filter((_, position) => position !== i),
                    )
                    setFeedback('')
                  }}
                >
                  {i === 0
                    ? tiles[index][0].toUpperCase() + tiles[index].slice(1)
                    : tiles[index]}
                </button>
              ))
            )}
          </div>
          <div className="choice-activity__tiles" lang="en">
            {tiles.map((word, i) => (
              <button
                type="button"
                key={i}
                disabled={
                  locked ||
                  words.includes(i) ||
                  words.length >=
                    Math.max(
                      ...options.map((option) => sentenceWords(option).length),
                    )
                }
                onClick={() => {
                  setWords((previous) => [...previous, i])
                  setFeedback('')
                  pronounce(word)
                }}
              >
                {word}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div
          className="choice-activity__options"
          role="group"
          aria-label="Ponuđeni odgovori"
        >
          {options.map((option, index) => (
            <div key={index} className="choice-activity__option">
              <button
                type="button"
                lang="en"
                className={`choice-activity__answer ${selected === index ? 'is-selected' : ''} ${completed && selected === index ? 'is-correct' : ''}`}
                aria-pressed={selected === index}
                disabled={locked}
                onClick={() => choose(index)}
              >
                {option}
              </button>
              <button
                type="button"
                className="choice-activity__listen"
                aria-label={`Poslušaj ${option}`}
                disabled={pending}
                onClick={() => pronounce(option)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 9h4l6-5v16l-6-5H3z" fill="currentColor" />
                  <path
                    d="M16 8q5 4 0 8m3-11q7 7 0 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}
      <p
        className={`choice-activity__feedback ${completed ? 'is-correct' : ''}`}
        role="status"
      >
        {feedback}
      </p>
      {audioMessage && (
        <p className="choice-activity__audio" role="status">
          {audioMessage}
        </p>
      )}
      {showHelp && !completed && (
        <p className="choice-activity__help">
          {HINTS[topic]} {builder && `Počni sa: ${sentenceWords(target)[0]}.`}
        </p>
      )}
      <div className="choice-activity__actions">
        <GameButton
          variant="secondary"
          disabled={locked}
          onClick={() => setShowHelp((previous) => !previous)}
        >
          {showHelp ? 'Sakrij pomoć' : 'Pomoć'}
        </GameButton>
        <GameButton
          variant="success"
          disabled={
            pending ||
            (!completed && (builder ? words.length === 0 : selected === null))
          }
          onClick={completed ? onComplete : checkAnswer}
        >
          <GameIcon name="check" />
          {pending ? 'Provjera...' : completed ? 'Nastavi' : 'Provjeri'}
        </GameButton>
        <GameButton variant="secondary" disabled={locked} onClick={reset}>
          Ponovi
        </GameButton>
      </div>
    </section>
  )
}
