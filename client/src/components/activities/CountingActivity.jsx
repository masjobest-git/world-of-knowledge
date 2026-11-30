import { useState } from 'react'

import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'
import ActivityItem from './ActivityItem'

import { isActivityCorrect } from '../../utils/questProgress.js'

import './CountingActivity.css'

const ITEMS = {
  apple: 'jabuku',
  carrot: 'šargarepu',
  pear: 'krušku',
}

export default function CountingActivity({ activity, onComplete }) {
  const [count, setCount] = useState(activity.initialCount)
  const [feedback, setFeedback] = useState('')
  const [showHelp, setShowHelp] = useState(false)
  const [completed, setCompleted] = useState(false)

  const itemName = ITEMS[activity.item]
  const isAdding = activity.type === 'add-items'

  const minimum = isAdding ? activity.initialCount : 0

  const maximum = isAdding
    ? activity.initialCount + activity.availableCount
    : activity.initialCount

  const available = maximum - count

  function addItem() {
    if (completed || count >= maximum) {
      return
    }

    setCount((previous) => Math.min(previous + 1, maximum))
    setFeedback('')
  }

  function removeItem() {
    if (completed || count <= minimum) {
      return
    }

    setCount((previous) => Math.max(previous - 1, minimum))
    setFeedback('')
  }

  function checkAnswer() {
    if (completed) {
      return
    }

    if (isActivityCorrect(activity, count)) {
      setCompleted(true)
      setShowHelp(false)
      setFeedback('Bravo! Uspješno si riješio zadatak!')
      return
    }

    setFeedback('Pokušaj ponovo. Pažljivo prebroj predmete.')
  }

  function resetActivity() {
    setCount(activity.initialCount)
    setFeedback('')
    setShowHelp(false)
    setCompleted(false)
  }

  return (
    <section className="counting-activity">
      <div className="counting-activity__workspace">
        <div className="counting-activity__basket">
          <h3>Tvoja korpa</h3>

          <div className="counting-activity__basket-items">
            {Array.from({ length: count }, (_, index) => (
              <button
                key={index}
                type="button"
                className="counting-activity__item"
                aria-label={`Ukloni ${itemName}`}
                disabled={completed || index < minimum}
                onClick={removeItem}
              >
                <ActivityItem item={activity.item} />
              </button>
            ))}
          </div>

          <div className="counting-activity__basket-base">
            <ActivityItem item="basket" className="activity-item--basket" />
          </div>
        </div>

        <div className="counting-activity__supplies">
          <h3>{isAdding ? 'Dodaj u korpu' : 'Pripremi za kupca'}</h3>

          <div className="counting-activity__items">
            {Array.from({ length: available }, (_, index) => (
              <button
                key={index}
                type="button"
                className="counting-activity__item"
                disabled={completed}
                aria-label={
                  isAdding
                    ? `Dodaj ${itemName} u korpu`
                    : `Vrati ${itemName} u korpu`
                }
                onClick={addItem}
              >
                <ActivityItem item={activity.item} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        className={`counting-activity__feedback ${
          completed ? 'is-correct' : ''
        }`}
        role="status"
      >
        {feedback}
      </div>

      {showHelp && !completed && (
        <p className="counting-activity__help">
          {isAdding
            ? `Dodirni ${activity.requiredCount} predmeta sa tezge.`
            : `Izvadi ${activity.requiredCount} predmeta iz korpe.`}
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
