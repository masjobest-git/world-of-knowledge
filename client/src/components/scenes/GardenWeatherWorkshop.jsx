import { useAudioSettings, useNarration } from '../../hooks/useGameAudio.js'
import { speakNarration, updateAudioSettings } from '../../utils/gameAudio.js'
import { useState } from 'react'
import { GARDEN_QUESTS } from '../../constants/gardenQuests.js'
import {
  getGardenWeatherLesson,
  readWeatherDrop,
} from '../../utils/gardenWeatherWorkshop.js'
import river from '../../assets/scenes/garden/weather/station.webp'
import WeatherExperiment from './WeatherExperiment.jsx'
import './GardenWeatherWorkshop.css'

const quests = GARDEN_QUESTS.filter((quest) => quest.topic === 'weather')
const icons = import.meta.glob('../../assets/scenes/garden/weather/*.svg', {
  eager: true,
  import: 'default',
  query: '?url',
})
const mime = 'application/x-wok-weather-answer'

function picture(name) {
  return icons[`../../assets/scenes/garden/weather/${name}.svg`]
}

export default function GardenWeatherWorkshop({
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
  const lesson = getGardenWeatherLesson(quest)
  const { auto: autoSpeak } = useAudioSettings()
  const [audioStatus, setAudioStatus] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const [experimentRun, setExperimentRun] = useState(0)
  const text = solved ? `Bravo! ${quest.fact}` : quest.prompt
  const count = quests.filter((item) => completedIds.includes(item.id)).length
  const chosen = selected !== null && !feedback ? lesson.icons[selected] : null
  const starter = lesson.starter

  useNarration(text, quest.id)

  function listen() {
    setAudioStatus(
      speakNarration(text)
        ? null
        : { id: quest.id, text: 'Glas nije dostupan na ovom uređaju.' },
    )
  }

  function drop(event) {
    event.preventDefault()
    setDragOver(false)
    const answer = readWeatherDrop(event.dataTransfer.getData(mime))
    if (answer !== null && !pending && !solved) onApply(answer)
  }

  return (
    <section
      className="garden-weather-workshop"
      aria-label="Vrijeme – Nikolina meteorološka stanica"
    >
      <div className="garden-weather-workshop__stage">
        <header className="garden-weather-workshop__header">
          <button type="button" onClick={onBack} disabled={pending}>
            ← Bašta
          </button>
          <h2>Vrijeme – Nikolina meteorološka stanica</h2>
          <span>★ {count}/10</span>
        </header>
        <div className="garden-weather-workshop__instruction">
          <small>Misija {quest.position}/10</small>
          <h3>{solved ? 'Bravo!' : lesson.title}</h3>
          <p>{text}</p>
          <div className="garden-weather-workshop__audio">
            <button type="button" onClick={listen}>
              ▶ {solved ? 'Poslušaj objašnjenje' : 'Poslušaj'}
            </button>
            <button
              type="button"
              aria-pressed={autoSpeak}
              onClick={() => {
                updateAudioSettings({ auto: !autoSpeak })
              }}
            >
              {autoSpeak ? 'Auto ♪' : 'Auto ×'}
            </button>
          </div>
          {audioStatus?.id === quest.id && (
            <small role="status">{audioStatus.text}</small>
          )}
        </div>
        <div className="garden-weather-workshop__scene">
          <img
            className="garden-weather-workshop__landscape"
            src={river}
            alt="Nikola kraj stola i meteorološke stanice"
            draggable="false"
          />
          <button
            type="button"
            className={`garden-weather-workshop__target ${dragOver ? 'is-drag-over' : ''} ${solved ? 'is-solved' : ''}`}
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
              <WeatherExperiment
                key={`${quest.id}-${experimentRun}`}
                position={quest.position}
              />
            ) : (
              <>
                {chosen || starter ? (
                  <img
                    className="garden-weather-workshop__sample"
                    src={picture(chosen || starter)}
                    alt=""
                    draggable="false"
                  />
                ) : (
                  <span className="garden-weather-workshop__marker">＋</span>
                )}
                <span className="garden-weather-workshop__target-label">
                  {dragOver
                    ? 'Pusti ovdje'
                    : chosen
                      ? 'Potvrdi izbor'
                      : 'Prevuci na sto'}
                </span>
              </>
            )}
          </button>
        </div>
        <p className="garden-weather-workshop__feedback" role="status">
          {solved
            ? 'Odlično! Pogledaj kako vrijeme funkcioniše.'
            : feedback || 'Izaberi odgovor ili prevuci karticu na sto.'}
        </p>
        <div
          className="garden-weather-workshop__cards"
          aria-label="Izaberi odgovor"
        >
          {quest.options.map((label, index) => (
            <button
              key={index}
              type="button"
              className={`garden-weather-workshop__card ${selected === index ? (solved ? 'is-correct' : feedback ? 'is-wrong' : 'is-selected') : ''} ${help && index === quest.activity.correctIndex ? 'is-guided' : ''}`}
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
                src={picture(lesson.icons[index])}
                alt=""
                draggable="false"
              />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div className="garden-weather-workshop__footer">
          <button
            type="button"
            className="garden-weather-workshop__primary"
            disabled={pending || (!solved && selected === null)}
            onClick={solved ? onNext : () => onApply(selected)}
          >
            {pending
              ? 'Provjeravamo…'
              : solved
                ? quest.position === 10
                  ? 'Završi oblast ✓'
                  : 'Nastavi ✓'
                : 'Provjeri ✓'}
          </button>
          {solved ? (
            <div className="garden-weather-workshop__actions">
              <button
                type="button"
                onClick={() => setExperimentRun((value) => value + 1)}
              >
                ↻ Ponovi prikaz
              </button>
            </div>
          ) : (
            <div className="garden-weather-workshop__actions">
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
            className="garden-weather-workshop__progress"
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
