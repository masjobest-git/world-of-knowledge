import { useState } from 'react'

import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'
import ActivityItem from './ActivityItem'
import ActivityBasket from './ActivityBasket'

import { isActivityCorrect } from '../../utils/questProgress.js'

import './CountingActivity.css'

export default function CountingActivity({ activity, onComplete }) {
  const [count, setCount] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [showHelp, setShowHelp] = useState(false)
  const [completed, setCompleted] = useState(false)

  const available = activity.availableCount - count

  function addItem() {
    if (completed || available <= 0) return
    setCount((previous) => Math.min(previous + 1, activity.availableCount))
    setFeedback('')
  }

  function removeItem() {
    if (completed || count <= 0) return
    setCount((previous) => Math.max(previous - 1, 0))
    setFeedback('')
  }

  function checkAnswer() {
    if (completed) return

    if (!isActivityCorrect(activity, count)) {
      setFeedback('Pokušaj ponovo. Pažljivo prebroj predmete.')
      return
    }

    setCompleted(true)
    setShowHelp(false)
    setFeedback('Bravo! Uspješno si riješio zadatak!')
  }

  function resetActivity() {
    setCount(0)
    setFeedback('')
    setShowHelp(false)
    setCompleted(false)
  }

  return (
    <section className="counting-activity">
      <div className="counting-activity__workspace">
        <div className="counting-activity__basket">
          <ActivityBasket>
            {Array.from({ length: count }, (_, index) => (
              <button
                key={index}
                type="button"
                className="counting-activity__item"
                aria-label="Ukloni jabuku"
                disabled={completed}
                onClick={removeItem}
              >
                <ActivityItem item={activity.item} />
              </button>
            ))}
          </ActivityBasket>
        </div>

        <div className="counting-activity__supplies">
          <h3>Dodaj u korpu</h3>
          <div className="counting-activity__items">
            {Array.from({ length: available }, (_, index) => (
              <button
                key={index}
                type="button"
                className="counting-activity__item"
                disabled={completed}
                aria-label="Dodaj jabuku u korpu"
                onClick={addItem}
              >
                <ActivityItem item={activity.item} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        className={`counting-activity__feedback ${completed ? 'is-correct' : ''}`}
        role="status"
      >
        {feedback}
      </div>

      {showHelp && !completed && (
        <p className="counting-activity__help">
          {`Dodirni ${activity.requiredCount} predmeta sa tezge.`}
        </p>
      )}

      <div className="counting-activity__actions">
        <GameButton
          variant="secondary"
          disabled={completed}
          onClick={() => setShowHelp((previous) => !previous)}
        >
          Pomoć
        </GameButton>
        <GameButton
          variant="success"
          onClick={completed ? onComplete : checkAnswer}
        >
          <GameIcon name="check" />
          {completed ? 'Nastavi' : 'Provjeri'}
        </GameButton>
        <GameButton
          variant="secondary"
          disabled={completed}
          onClick={resetActivity}
        >
          Ponovi
        </GameButton>
      </div>
    </section>
  )
}
