import { useEffect, useState } from 'react'
import { GARDEN_QUESTS } from '../../constants/gardenQuests.js'
import {
  getPlantLesson,
  getPlantStage,
  isPlantAnswer,
} from '../../utils/plantWorkshop.js'
import greenhouse from '../../assets/scenes/garden/plants/greenhouse.webp'
import GardenPlant from './GardenPlant'
import basketIcon from '../../assets/scenes/garden/plants/basket.webp'
import beeIcon from '../../assets/scenes/garden/plants/bee.webp'
import coverIcon from '../../assets/scenes/garden/plants/cover.webp'
import cultivatorIcon from '../../assets/scenes/garden/plants/cultivator.webp'
import fruitIcon from '../../assets/scenes/garden/plants/fruit.webp'
import leafIcon from '../../assets/scenes/garden/plants/leaf.webp'
import rakeIcon from '../../assets/scenes/garden/plants/rake.webp'
import rootIcon from '../../assets/scenes/garden/plants/root.webp'
import seedIcon from '../../assets/scenes/garden/plants/seed.webp'
import soilIcon from '../../assets/scenes/garden/plants/soil.webp'
import sunIcon from '../../assets/scenes/garden/plants/sun.webp'
import trowelIcon from '../../assets/scenes/garden/plants/trowel.webp'
import waterIcon from '../../assets/scenes/garden/plants/water.webp'
import './GardenPlantWorkshop.css'

const plants = GARDEN_QUESTS.filter((quest) => quest.topic === 'plants')

const pictures = {
  basket: basketIcon,
  bee: beeIcon,
  cover: coverIcon,
  cultivator: cultivatorIcon,
  fruit: fruitIcon,
  leaf: leafIcon,
  rake: rakeIcon,
  root: rootIcon,
  seed: seedIcon,
  soil: soilIcon,
  sun: sunIcon,
  trowel: trowelIcon,
  water: waterIcon,
}

function PlantIcon({ name }) {
  return (
    <img
      className="plant-workshop__icon"
      src={pictures[name]}
      alt=""
      draggable="false"
    />
  )
}

function speakPlantText(text) {
  const speech = window.speechSynthesis
  const voices = speech?.getVoices() ?? []
  const localVoices = voices.filter((item) =>
    /^(sr|hr|bs|cnr)([-_]|$)/i.test(item.lang),
  )
  const voice =
    localVoices.find((item) => /lana/i.test(item.name)) ?? localVoices[0]
  if (!speech || !voice || !window.SpeechSynthesisUtterance) return false
  speech.cancel()
  const utterance = new window.SpeechSynthesisUtterance(text)
  utterance.voice = voice
  utterance.lang = voice.lang
  utterance.rate = 0.85
  speech.speak(utterance)
  return true
}

export default function GardenPlantWorkshop({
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
  const lesson = getPlantLesson(quest)
  const [audioStatus, setAudioStatus] = useState(null)
  const [autoSpeak, setAutoSpeak] = useState(true)
  const spokenText = solved ? quest.fact : quest.prompt
  const stage = getPlantStage(quest.position, solved)
  const count = plants.filter((item) => completedIds.includes(item.id)).length

  useEffect(() => {
    const speech = window.speechSynthesis
    if (!speech) return
    if (!autoSpeak) return () => speech.cancel()
    let spoken = false
    function speakWhenReady() {
      if (!spoken) spoken = speakPlantText(spokenText)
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
      speakPlantText(spokenText)
        ? null
        : { id: quest.id, message: 'Glas nije dostupan na ovom uređaju.' },
    )
  }

  function drop(event) {
    event.preventDefault()
    const value = event.dataTransfer.getData('application/x-wok-plant-answer')
    if (!/^[012]$/.test(value) || pending || solved) return
    const answer = Number(value)
    if (isPlantAnswer(answer)) {
      onSelect(answer)
      onApply(answer)
    }
  }

  return (
    <section
      className="plant-workshop"
      aria-label="Biljni svijet – Mali baštovan"
    >
      <div className="plant-workshop__stage">
        <header className="plant-workshop__header">
          <button
            className="plant-workshop__button plant-workshop__back"
            type="button"
            onClick={onBack}
            disabled={pending}
          >
            ← Bašta
          </button>
          <h2 className="plant-workshop__title">
            Biljni svijet – Mali baštovan
          </h2>
          <span
            className="plant-workshop__score"
            aria-label={`${count} od 10 misija`}
          >
            ★ {count}/10
          </span>
        </header>
        <div className="plant-workshop__instruction">
          <span>Misija {quest.position}/10</span>
          <h3>{solved ? 'Bravo!' : `${lesson.title}!`}</h3>
          <p>{solved ? quest.fact : quest.prompt}</p>
          <div className="plant-workshop__audio">
            <button
              type="button"
              className="plant-workshop__listen"
              onClick={listen}
            >
              ▶ {solved ? 'Poslušaj objašnjenje' : 'Poslušaj'}
            </button>
            <button
              type="button"
              className="plant-workshop__auto"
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
            <small role="status">{audioStatus.message}</small>
          )}
        </div>
        <div className="plant-workshop__garden">
          <img
            className="plant-workshop__background"
            src={greenhouse}
            alt=""
            draggable="false"
          />
          <div
            className={`plant-workshop__display ${solved ? 'is-solved' : ''}`}
          >
            <GardenPlant
              stage={stage}
              inspectRoots={quest.position === 6}
              action={solved ? quest.position : null}
            />
            <button
              type="button"
              className="plant-workshop__target"
              aria-label="Primijeni izabranu radnju na gredicu"
              disabled={pending || solved || selected === null}
              onClick={() => onApply(selected)}
              onDragOver={(event) => {
                if (!pending && !solved) {
                  event.preventDefault()
                  event.dataTransfer.dropEffect = 'copy'
                }
              }}
              onDrop={drop}
            />
          </div>
        </div>
        <p className="plant-workshop__feedback" role="status">
          {solved
            ? 'Odlično! Biljka napreduje.'
            : feedback ||
              (selected !== null
                ? lesson.direction
                : 'Izaberi odgovarajući predmet.')}
        </p>
        <div className="plant-workshop__tools" aria-label="Izaberi radnju">
          {lesson.options.map(({ label, answer, icon }) => (
            <button
              key={answer}
              type="button"
              className={`plant-workshop__tool ${selected === answer ? 'is-selected' : ''} ${help && answer === quest.activity.correctIndex ? 'is-guided' : ''}`}
              aria-pressed={selected === answer}
              disabled={pending || solved}
              draggable={!pending && !solved}
              onDragStart={(event) => {
                event.dataTransfer.setData(
                  'application/x-wok-plant-answer',
                  String(answer),
                )
                event.dataTransfer.effectAllowed = 'copy'
                onSelect(answer)
              }}
              onClick={() => onSelect(answer)}
            >
              <PlantIcon name={icon} />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div className="plant-workshop__footer">
          <button
            type="button"
            className="plant-workshop__button plant-workshop__primary"
            disabled={pending || (!solved && selected === null)}
            onClick={solved ? onNext : () => onApply(selected)}
          >
            {pending
              ? 'Provjeravamo…'
              : solved
                ? quest.position === 10
                  ? 'Završi oblast ✓'
                  : 'Nastavi ✓'
                : 'Primijeni ✓'}
          </button>
          <div
            className="plant-workshop__progress"
            aria-label="Napredak radionice"
          >
            {plants.map((item) => (
              <span
                key={item.id}
                className={`${completedIds.includes(item.id) ? 'is-done' : ''} ${item.id === quest.id ? 'is-current' : ''}`}
              >
                {completedIds.includes(item.id) ? '✓' : item.position}
              </span>
            ))}
          </div>
          <div className="plant-workshop__actions">
            {!solved && (
              <button
                type="button"
                className="plant-workshop__button"
                disabled={pending || selected === null}
                onClick={onReset}
              >
                Ponovi
              </button>
            )}
            {!solved && (
              <button
                type="button"
                className="plant-workshop__button plant-workshop__help"
                disabled={pending}
                onClick={onHelp}
              >
                💡 Pomoć
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
