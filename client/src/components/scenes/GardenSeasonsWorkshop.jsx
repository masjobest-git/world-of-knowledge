import { useEffect, useState } from 'react'
import { GARDEN_QUESTS } from '../../constants/gardenQuests.js'
import {
  getGardenSeasonsLesson,
  readSeasonsDrop,
  getSeasonsPanorama,
} from '../../utils/gardenSeasonsWorkshop.js'
import SeasonsExperiment from './SeasonsExperiment.jsx'
import './GardenSeasonsWorkshop.css'

const quests = GARDEN_QUESTS.filter((quest) => quest.topic === 'seasons')
const icons = import.meta.glob(
  '../../assets/scenes/garden/seasons/*.{svg,webp}',
  {
    eager: true,
    import: 'default',
    query: '?url',
  },
)
const mime = 'application/x-wok-seasons-answer'

function picture(name) {
  return (
    icons[`../../assets/scenes/garden/seasons/${name}.webp`] ??
    icons[`../../assets/scenes/garden/seasons/${name}.svg`]
  )
}

function speak(text) {
  const speech = window.speechSynthesis
  const voices = speech?.getVoices() ?? []
  const local = voices.filter((voice) =>
    /^(sr|hr|bs|cnr)([-_]|$)/i.test(voice.lang),
  )
  const voice = local.find((item) => /lana/i.test(item.name)) ?? local[0]
  if (!speech || !voice || !window.SpeechSynthesisUtterance) return false
  speech.cancel()
  const utterance = new window.SpeechSynthesisUtterance(text)
  utterance.voice = voice
  utterance.lang = voice.lang
  utterance.rate = 0.85
  speech.speak(utterance)
  return true
}

export default function GardenSeasonsWorkshop({
  quest,
  completedIds,
  selected,
  solved,
  pending,
  help,
  feedback,
  onSelect,
  onApply,
  onNext,
  onHelp,
  onReset,
  onBack,
}) {
  const lesson = getGardenSeasonsLesson(quest)
  const [autoSpeak, setAutoSpeak] = useState(true)
  const [audioStatus, setAudioStatus] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const [experimentRun, setExperimentRun] = useState(0)
  const [finaleReadyKey, setFinaleReadyKey] = useState(null)
  const text = solved ? quest.fact : quest.prompt
  const spokenText =
    solved && quest.position === 10
      ? `${text} Bravo, mali istraživaču! Zajedno smo oživjeli čarobno drvo!`
      : text
  const finale = solved && quest.position === 10
  const finaleKey = `${quest.id}-${experimentRun}`
  const finaleReady = !finale || finaleReadyKey === finaleKey
  const count = quests.filter((item) => completedIds.includes(item.id)).length
  const chosen = selected !== null && !feedback ? lesson.icons[selected] : null
  const panoramas = getSeasonsPanorama(quest.position, solved)

  useEffect(() => {
    const pictures = ['spring', 'summer', 'autumn', 'winter'].map((name) =>
      picture(`panorama-${name}`),
    )
    pictures.push(picture('magic-tree'))
    pictures.forEach((src) => {
      const image = new Image()
      image.src = src
    })
  }, [])

  useEffect(() => {
    if (!finale) return
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    const timer = window.setTimeout(
      () => setFinaleReadyKey(finaleKey),
      reduced ? 0 : 7100,
    )
    return () => window.clearTimeout(timer)
  }, [finale, finaleKey])

  useEffect(() => {
    const speech = window.speechSynthesis
    if (!speech) return
    if (!autoSpeak) return () => speech.cancel()
    let spoken = false
    function speakWhenReady() {
      if (!spoken) spoken = speak(spokenText)
    }
    speakWhenReady()
    if (!spoken) speech.addEventListener('voiceschanged', speakWhenReady)
    return () => {
      speech.removeEventListener('voiceschanged', speakWhenReady)
      speech.cancel()
    }
  }, [quest.id, spokenText, autoSpeak])

  function listen() {
    setAudioStatus(
      speak(spokenText)
        ? null
        : { id: quest.id, text: 'Glas nije dostupan na ovom uređaju.' },
    )
  }

  function drop(event) {
    event.preventDefault()
    setDragOver(false)
    const answer = readSeasonsDrop(event.dataTransfer.getData(mime))
    if (answer !== null && !pending && !solved) onApply(answer)
  }

  return (
    <section
      className="garden-seasons-workshop"
      aria-label="Godišnja doba – Lanino čarobno drvo"
    >
      <div className="garden-seasons-workshop__stage">
        <header className="garden-seasons-workshop__header">
          <button type="button" onClick={onBack} disabled={pending}>
            ← Bašta
          </button>
          <h2>Godišnja doba – Lanino čarobno drvo</h2>
          <span>★ {count}/10</span>
        </header>
        <div className="garden-seasons-workshop__instruction">
          <small>Misija {quest.position}/10</small>
          <h3>{solved ? 'Bravo!' : lesson.title}</h3>
          <p>{text}</p>
          <div className="garden-seasons-workshop__audio">
            <button type="button" onClick={listen}>
              ▶ {solved ? 'Poslušaj objašnjenje' : 'Poslušaj'}
            </button>
            <button
              type="button"
              aria-pressed={autoSpeak}
              onClick={() => {
                window.speechSynthesis?.cancel()
                setAutoSpeak((value) => !value)
              }}
            >
              {autoSpeak ? 'Auto ♪' : 'Auto ×'}
            </button>
          </div>
          {audioStatus?.id === quest.id && (
            <small role="status">{audioStatus.text}</small>
          )}
        </div>
        <div className="garden-seasons-workshop__scene">
          <div
            key={`${quest.id}-${solved}-${experimentRun}`}
            className={`garden-seasons-workshop__panoramas ${solved && quest.position === 10 ? 'is-finale' : ''}`}
            aria-hidden="true"
          >
            {panoramas.map((name, index) => (
              <img
                key={name}
                className={`garden-seasons-workshop__landscape panorama-layer-${index}`}
                src={picture(name === 'magic-tree' ? name : `panorama-${name}`)}
                alt=""
                draggable="false"
              />
            ))}
            {solved && quest.position !== 9 && (
              <div
                className="garden-seasons-workshop__magic"
                aria-hidden="true"
              >
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
            )}
          </div>
          <button
            type="button"
            className={`garden-seasons-workshop__target ${dragOver ? 'is-drag-over' : ''} ${solved ? 'is-solved' : ''}`}
            disabled={pending || solved}
            aria-label="Prevuci karticu ovdje ili potvrdi izbor"
            onClick={() => {
              if (selected !== null && !feedback) onApply(selected)
            }}
            onDragOver={(event) => {
              if (
                !pending &&
                !solved &&
                event.dataTransfer.types.includes(mime)
              ) {
                event.preventDefault()
                event.dataTransfer.dropEffect = 'copy'
                setDragOver(true)
              }
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={drop}
          >
            {solved ? (
              quest.position === 9 ? (
                <SeasonsExperiment
                  key={`${quest.id}-${experimentRun}`}
                  position={quest.position}
                  picture={picture}
                />
              ) : null
            ) : (
              <>
                <span className="garden-seasons-workshop__marker">＋</span>
                <span className="garden-seasons-workshop__target-label">
                  {dragOver
                    ? 'Pusti ovdje'
                    : chosen
                      ? 'Potvrdi izbor'
                      : 'Prevuci na drvo'}
                </span>
              </>
            )}
          </button>
        </div>
        <p className="garden-seasons-workshop__feedback" role="status">
          {solved
            ? quest.position === 10
              ? 'Bravo! Sva četiri godišnja doba čine jednu godinu.'
              : 'Odlično! Pogledaj kako se priroda oko Lane mijenja.'
            : feedback || 'Izaberi odgovor ili ga prevuci na čarobno drvo.'}
        </p>
        <div
          className="garden-seasons-workshop__cards"
          aria-label="Izaberi odgovor"
        >
          {quest.options.map((label, index) => (
            <button
              key={index}
              type="button"
              className={`garden-seasons-workshop__card ${selected === index ? (solved ? 'is-correct' : feedback ? 'is-wrong' : 'is-selected') : ''} ${help && index === quest.activity.correctIndex ? 'is-guided' : ''}`}
              aria-pressed={selected === index}
              disabled={pending || solved}
              draggable={!pending && !solved}
              onClick={() => onSelect(index)}
              onDragStart={(event) => {
                event.dataTransfer.setData(mime, String(index))
                event.dataTransfer.effectAllowed = 'copy'
                const image = event.currentTarget.querySelector('img')
                if (image && event.dataTransfer.setDragImage)
                  event.dataTransfer.setDragImage(
                    image,
                    image.width / 2,
                    image.height / 2,
                  )
              }}
              onDragEnd={() => setDragOver(false)}
            >
              <img
                src={
                  picture(`answer-${lesson.icons[index]}`) ??
                  picture(lesson.icons[index])
                }
                alt=""
                draggable="false"
              />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div className="garden-seasons-workshop__footer">
          <button
            type="button"
            className="garden-seasons-workshop__primary"
            disabled={pending || !finaleReady || (!solved && selected === null)}
            onClick={solved ? onNext : () => onApply(selected)}
          >
            {pending
              ? 'Provjeravamo…'
              : !finaleReady
                ? 'Čarolija traje…'
                : solved
                  ? quest.position === 10
                    ? 'Završi avanturu ✓'
                    : 'Nastavi ✓'
                  : 'Provjeri ✓'}
          </button>
          {solved ? (
            <div className="garden-seasons-workshop__actions">
              <button
                type="button"
                onClick={() => setExperimentRun((value) => value + 1)}
              >
                ↻ Ponovi čaroliju
              </button>
            </div>
          ) : (
            <div className="garden-seasons-workshop__actions">
              <button
                type="button"
                disabled={pending || selected === null}
                onClick={onReset}
              >
                Ponovi
              </button>
              <button type="button" disabled={pending} onClick={onHelp}>
                💡 Pomoć
              </button>
            </div>
          )}
          <div
            className="garden-seasons-workshop__progress"
            aria-label="Napredak radionice"
          >
            {quests.map((item) => (
              <span
                key={item.id}
                className={`${completedIds.includes(item.id) ? 'is-done' : ''} ${item.id === quest.id ? 'is-current' : ''}`}
              >
                {completedIds.includes(item.id) ? '✓' : item.position}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
