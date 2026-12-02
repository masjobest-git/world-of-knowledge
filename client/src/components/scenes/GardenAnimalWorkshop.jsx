import { useEffect, useState } from 'react'
import { GARDEN_QUESTS } from '../../constants/gardenQuests.js'
import { getGardenAnimalLesson } from '../../utils/gardenAnimalWorkshop.js'
import { isPlantAnswer } from '../../utils/plantWorkshop.js'
import nature from '../../assets/scenes/garden/animals/nature.webp'
import frog from '../../assets/scenes/garden/animals/frog.webp'
import bird from '../../assets/scenes/garden/animals/bird.webp'
import fish from '../../assets/scenes/garden/animals/fish.webp'
import rabbit from '../../assets/scenes/garden/animals/rabbit.webp'
import bee from '../../assets/scenes/garden/animals/bee.webp'
import dog from '../../assets/scenes/garden/animals/dog.webp'
import cat from '../../assets/scenes/garden/animals/cat.webp'
import duck from '../../assets/scenes/garden/animals/duck.webp'
import squirrel from '../../assets/scenes/garden/animals/squirrel.webp'
import turtle from '../../assets/scenes/garden/animals/turtle.webp'
import deer from '../../assets/scenes/garden/animals/deer.webp'
import crow from '../../assets/scenes/garden/animals/crow.webp'
import snail from '../../assets/scenes/garden/animals/snail.webp'
import butterfly from '../../assets/scenes/garden/animals/butterfly.webp'
import hedgehog from '../../assets/scenes/garden/animals/hedgehog.webp'
import hen from '../../assets/scenes/garden/animals/hen.webp'
import chase from '../../assets/scenes/garden/animals/chase.webp'
import touch from '../../assets/scenes/garden/animals/touch.webp'
import observe from '../../assets/scenes/garden/animals/observe.webp'
import smoke from '../../assets/scenes/garden/animals/smoke.webp'
import care from '../../assets/scenes/garden/animals/care.webp'
import plastic from '../../assets/scenes/garden/animals/plastic.webp'
import './GardenAnimalWorkshop.css'

const animals = GARDEN_QUESTS.filter((quest) => quest.topic === 'animals')
const pictures = {
  frog,
  bird,
  fish,
  rabbit,
  bee,
  dog,
  cat,
  duck,
  squirrel,
  turtle,
  deer,
  crow,
  snail,
  butterfly,
  hedgehog,
  hen,
  chase,
  touch,
  observe,
  smoke,
  care,
  plastic,
}

function speakAnimalText(text) {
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

export default function GardenAnimalWorkshop({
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
  const lesson = getGardenAnimalLesson(quest)
  const [audioStatus, setAudioStatus] = useState(null)
  const [autoSpeak, setAutoSpeak] = useState(true)
  const [dragOver, setDragOver] = useState(false)
  const [dragging, setDragging] = useState(false)
  const spokenText = solved ? quest.fact : quest.prompt
  const count = animals.filter((item) => completedIds.includes(item.id)).length
  const actionMission = quest.position >= 9
  const habitat = actionMission
    ? 'action'
    : quest.position === 6
      ? 'bank'
      : lesson.habitat
  const destination = {
    tree: 'drvo',
    pond: 'jezero',
    bank: 'obalu',
    flowers: 'cvijeće',
    meadow: 'livadu',
    action: 'mjesto za odgovor',
  }[habitat]
  const preview = selected !== null && (solved || !feedback)
  const choiceLabel = actionMission ? 'karticu' : 'životinju'

  useEffect(() => {
    const speech = window.speechSynthesis
    if (!speech) return
    if (!autoSpeak) return () => speech.cancel()
    let spoken = false
    function speakWhenReady() {
      if (!spoken) spoken = speakAnimalText(spokenText)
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
      speakAnimalText(spokenText)
        ? null
        : { id: quest.id, message: 'Glas nije dostupan na ovom uređaju.' },
    )
  }

  function drop(event) {
    event.preventDefault()
    setDragOver(false)
    setDragging(false)
    const value = event.dataTransfer.getData('application/x-wok-animal-answer')
    if (!/^[012]$/.test(value) || pending || solved) return
    const answer = Number(value)
    if (isPlantAnswer(answer)) {
      onApply(answer)
    }
  }

  return (
    <section
      className="garden-animal-workshop"
      aria-label="Životinjski svijet – Mali istraživač prirode"
    >
      <div className="garden-animal-workshop__stage">
        <header className="garden-animal-workshop__header">
          <button
            className="garden-animal-workshop__button garden-animal-workshop__back"
            type="button"
            onClick={onBack}
            disabled={pending}
          >
            ← Bašta
          </button>
          <h2 className="garden-animal-workshop__title">
            Životinjski svijet – Mali istraživač prirode
          </h2>
          <span
            className="garden-animal-workshop__score"
            aria-label={`${count} od 10 misija`}
          >
            ★ {count}/10
          </span>
        </header>
        <div className="garden-animal-workshop__instruction">
          <span>Misija {quest.position}/10</span>
          <h3>{solved ? 'Bravo!' : lesson.title}</h3>
          <p>{solved ? quest.fact : quest.prompt}</p>
          <div className="garden-animal-workshop__audio">
            <button
              type="button"
              className="garden-animal-workshop__listen"
              onClick={listen}
            >
              ▶ {solved ? 'Poslušaj objašnjenje' : 'Poslušaj'}
            </button>
            <button
              type="button"
              className="garden-animal-workshop__auto"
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
        <div className="garden-animal-workshop__garden">
          <img
            className="garden-animal-workshop__background"
            src={nature}
            alt=""
            draggable="false"
          />
          <div
            className={`garden-animal-workshop__display ${solved ? 'is-solved' : ''} ${preview ? 'has-preview' : ''} ${dragging ? 'is-dragging' : ''}`}
            data-habitat={habitat}
          >
            <button
              type="button"
              className={`garden-animal-workshop__target ${dragOver ? 'is-drag-over' : ''}`}
              aria-label={`Prevuci ${choiceLabel} na ${destination} ili potvrdi odabrani odgovor`}
              disabled={pending || solved}
              onClick={() => {
                if (selected !== null && !pending && !solved) onApply(selected)
              }}
              onDragOver={(event) => {
                if (
                  !pending &&
                  !solved &&
                  event.dataTransfer.types.includes(
                    'application/x-wok-animal-answer',
                  )
                ) {
                  event.preventDefault()
                  event.dataTransfer.dropEffect = 'copy'
                  setDragOver(true)
                }
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={drop}
            >
              {preview ? (
                <img
                  className="garden-animal-workshop__placed"
                  src={pictures[lesson.icons[selected]]}
                  alt=""
                  draggable="false"
                />
              ) : (
                <span
                  className="garden-animal-workshop__marker"
                  aria-hidden="true"
                >
                  ＋
                </span>
              )}
              {!solved && !preview && (
                <span className="garden-animal-workshop__target-label">
                  {dragOver ? 'Pusti ovdje' : 'Prevuci ovdje'}
                </span>
              )}
              {solved && (
                <span
                  className="garden-animal-workshop__success"
                  aria-hidden="true"
                >
                  ✓
                </span>
              )}
            </button>
          </div>
        </div>
        <p className="garden-animal-workshop__feedback" role="status">
          {solved
            ? 'Odlično! Otkrili smo nešto novo.'
            : feedback ||
              (actionMission
                ? 'Izaberi ili prevuci karticu i potvrdi odgovor.'
                : 'Izaberi životinju ili je prevuci u označeno stanište.')}
        </p>
        <div
          className="garden-animal-workshop__tools"
          aria-label="Izaberi odgovor"
        >
          {quest.options.map((label, answer) => (
            <button
              key={answer}
              type="button"
              className={`garden-animal-workshop__tool ${selected === answer ? (solved ? 'is-correct' : feedback ? 'is-wrong' : 'is-selected') : ''} ${help && answer === quest.activity.correctIndex ? 'is-guided' : ''}`}
              aria-pressed={selected === answer}
              disabled={pending || solved}
              draggable={!pending && !solved}
              onDragStart={(event) => {
                setDragging(true)
                event.dataTransfer.setData(
                  'application/x-wok-animal-answer',
                  String(answer),
                )
                event.dataTransfer.effectAllowed = 'copy'
                const icon = event.currentTarget.querySelector('img')
                if (icon && event.dataTransfer.setDragImage) {
                  event.dataTransfer.setDragImage(
                    icon,
                    icon.width / 2,
                    icon.height / 2,
                  )
                }
              }}
              onDragEnd={() => {
                setDragOver(false)
                setDragging(false)
              }}
              onClick={() => onSelect(answer)}
            >
              <img
                className="garden-animal-workshop__icon"
                src={pictures[lesson.icons[answer]]}
                alt=""
                draggable="false"
              />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div className="garden-animal-workshop__footer">
          <button
            type="button"
            className="garden-animal-workshop__button garden-animal-workshop__primary"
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
          <div
            className="garden-animal-workshop__progress"
            aria-label="Napredak radionice"
          >
            {animals.map((item) => (
              <span
                key={item.id}
                className={`${completedIds.includes(item.id) ? 'is-done' : ''} ${item.id === quest.id ? 'is-current' : ''}`}
              >
                {completedIds.includes(item.id) ? '✓' : item.position}
              </span>
            ))}
          </div>
          <div className="garden-animal-workshop__actions">
            {!solved && (
              <button
                type="button"
                className="garden-animal-workshop__button"
                disabled={pending || selected === null}
                onClick={onReset}
              >
                Ponovi
              </button>
            )}
            {!solved && (
              <button
                type="button"
                className="garden-animal-workshop__button garden-animal-workshop__help"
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
