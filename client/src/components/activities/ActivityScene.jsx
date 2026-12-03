import { useState } from 'react'
import { useNarration } from '../../hooks/useGameAudio.js'
import {
  speakNarration,
  marketExplanation,
  marketNarration,
} from '../../utils/gameAudio.js'

import ActivityRenderer from './ActivityRenderer'
import { getArithmeticEquation } from '../../utils/arithmetic.js'
import GameIcon from '../ui/GameIcon'
import stallBackground from '../../assets/scenes/activities/market/market-stall.webp'

import './ActivityScene.css'

const portraits = import.meta.glob('../../assets/characters/npc/*.webp', {
  eager: true,
  import: 'default',
})

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M6 17H15L27 7V41L15 31H6Z" fill="currentColor" />
      <path
        d="M33 14Q43 24 33 34M38 7Q54 24 38 41"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default function ActivityScene({
  quest,
  npcName,
  npcSymbol,
  npcImage,
  backgroundImage,
  totalQuestions,
  areaTitle = 'Pijaca',
  onComplete,
  onValidate,
  pending,
}) {
  const [audioMessage, setAudioMessage] = useState('')
  const [answered, setAnswered] = useState(false)
  const name = npcName.toLowerCase()
  const assetName = name === 'boris' ? 'bodin' : name
  const character =
    npcImage || portraits[`../../assets/characters/npc/${assetName}.webp`]
  const counting = ['add-items', 'remove-items'].includes(quest.activity.type)
  const isIllustrated =
    ['nikola', 'milica', 'petar', 'bodin', 'jovana', 'stefan'].includes(
      assetName,
    ) || Boolean(npcImage)
  const arithmetic = getArithmeticEquation(quest.activity)
  const spokenText = answered
    ? marketExplanation(quest.activity)
    : marketNarration(quest.activity)
  useNarration(spokenText, quest.id)

  function repeatInstruction() {
    setAudioMessage(
      speakNarration(
        answered
          ? marketExplanation(quest.activity)
          : marketNarration(quest.activity),
      )
        ? ''
        : 'Lokalni glas nije dostupan. Provjeri podešavanja zvuka.',
    )
  }

  async function validate(answer, localCorrect) {
    const correct = await onValidate(answer, localCorrect)
    if (correct) setAnswered(true)
    return correct
  }

  return (
    <section
      className={`activity-scene ${arithmetic ? 'activity-scene--arithmetic' : counting ? 'activity-scene--counting' : 'activity-scene--other'}`}
    >
      <img
        className="activity-scene__background"
        src={backgroundImage || stallBackground}
        alt=""
        draggable="false"
      />
      <div className="activity-scene__environment">
        <header className="activity-scene__header">
          <div className="activity-scene__task-number">
            {areaTitle} – Misija {quest.position}/{totalQuestions}
          </div>
          <div
            className="activity-scene__progress"
            aria-label={`Zadatak ${quest.position} od ${totalQuestions}`}
          >
            {Array.from({ length: totalQuestions }, (_, index) => (
              <span
                key={index}
                className={`activity-scene__progress-step ${index + 1 < quest.position ? 'is-completed' : index + 1 === quest.position ? 'is-current' : ''}`}
              >
                {index + 1 < quest.position && (
                  <GameIcon name="check" size="small" />
                )}
              </span>
            ))}
          </div>
        </header>
        <div className="activity-scene__conversation">
          <div
            className={`activity-scene__npc ${isIllustrated ? 'is-illustrated' : 'is-portrait'}`}
          >
            {character ? (
              <img src={character} alt={npcName} draggable="false" />
            ) : (
              <span aria-hidden="true">{npcSymbol}</span>
            )}
            <strong>{npcName}</strong>
          </div>
          <div className="activity-scene__speech">
            <button
              type="button"
              className="activity-scene__speaker"
              aria-label={answered ? 'Poslušaj objašnjenje' : 'Ponovi uputstvo'}
              onClick={repeatInstruction}
            >
              <SpeakerIcon />
            </button>
            <p>{quest.dialogue}</p>
          </div>
          {audioMessage && (
            <p className="activity-scene__audio-message" role="status">
              {audioMessage}
            </p>
          )}
        </div>
        <div className="activity-scene__table">
          <ActivityRenderer
            key={quest.id}
            activity={quest.activity}
            equation={arithmetic}
            onComplete={onComplete}
            onValidate={validate}
            pending={pending}
          />
        </div>
      </div>
    </section>
  )
}
