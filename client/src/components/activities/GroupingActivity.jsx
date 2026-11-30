import { useState } from 'react'

import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'
import ActivityItem from './ActivityItem'

import { isActivityCorrect } from '../../utils/questProgress.js'

import './GroupingActivity.css'

export default function GroupingActivity({ activity, onComplete }) {
  const [groups, setGroups] = useState(() => Array(activity.groups).fill(0))

  const [result, setResult] = useState('')
  const [feedback, setFeedback] = useState('')
  const [showHelp, setShowHelp] = useState(false)
  const [completed, setCompleted] = useState(false)

  const isMultiplication = activity.type === 'multiply'

  const usedItems = groups.reduce((sum, count) => sum + count, 0)

  const remainingItems = activity.availableItems - usedItems

  function addItem(index) {
    if (completed || remainingItems <= 0) {
      return
    }

    setGroups((previous) =>
      previous.map((count, groupIndex) =>
        groupIndex === index ? count + 1 : count,
      ),
    )

    setFeedback('')
  }

  function removeItem(index) {
    if (completed || groups[index] === 0) {
      return
    }

    setGroups((previous) =>
      previous.map((count, groupIndex) =>
        groupIndex === index ? count - 1 : count,
      ),
    )

    setFeedback('')
  }

  function checkAnswer() {
    if (completed) {
      return
    }

    if (
      result.trim() !== '' &&
      isActivityCorrect(activity, {
        groups,
        result: Number(result),
      })
    ) {
      setCompleted(true)
      setShowHelp(false)
      setFeedback('Bravo! Odlično si rasporedio proizvode!')
      return
    }

    setFeedback('Pokušaj ponovo. Provjeri raspored i rezultat.')
  }

  function resetActivity() {
    setGroups(Array(activity.groups).fill(0))
    setResult('')
    setFeedback('')
    setShowHelp(false)
    setCompleted(false)
  }

  return (
    <section className="grouping-activity">
      <div className="grouping-activity__stock">
        <h3>Proizvodi na raspolaganju</h3>

        <div className="grouping-activity__stock-items">
          {Array.from({ length: remainingItems }, (_, index) => (
            <ActivityItem
              key={index}
              item={activity.item}
              className="activity-item--small"
            />
          ))}
        </div>

        <strong>Preostalo: {remainingItems}</strong>
      </div>

      <div className="grouping-activity__groups">
        {groups.map((count, index) => (
          <div className="grouping-activity__group" key={index}>
            <div className="grouping-activity__group-icon">
              {isMultiplication ? (
                <ActivityItem item="basket" />
              ) : (
                <span aria-hidden="true">🧑</span>
              )}
            </div>

            <h3>
              {isMultiplication ? 'Korpa' : 'Kupac'} {index + 1}
            </h3>

            <div className="grouping-activity__group-items">
              {Array.from({ length: count }, (_, itemIndex) => (
                <ActivityItem
                  key={itemIndex}
                  item={activity.item}
                  className="activity-item--small"
                />
              ))}
            </div>

            <strong>{count}</strong>

            <div className="grouping-activity__controls">
              <button
                type="button"
                disabled={completed || count === 0}
                onClick={() => removeItem(index)}
                aria-label={`Ukloni proizvod iz grupe ${index + 1}`}
              >
                −
              </button>

              <button
                type="button"
                disabled={completed || remainingItems === 0}
                onClick={() => addItem(index)}
                aria-label={`Dodaj proizvod u grupu ${index + 1}`}
              >
                +
              </button>
            </div>
          </div>
        ))}
      </div>

      <label className="grouping-activity__answer">
        <span>
          {isMultiplication
            ? 'Koliko proizvoda ima ukupno?'
            : 'Koliko proizvoda dobija svaki kupac?'}
        </span>

        <input
          type="number"
          min="0"
          max={activity.availableItems}
          inputMode="numeric"
          value={result}
          disabled={completed}
          onChange={(event) => {
            setResult(event.target.value)
            setFeedback('')
          }}
        />
      </label>

      <div
        className={`grouping-activity__feedback ${
          completed ? 'is-correct' : ''
        }`}
        role="status"
      >
        {feedback}
      </div>

      {showHelp && !completed && (
        <p className="grouping-activity__help">
          {isMultiplication
            ? `U svakoj korpi treba da bude po ${activity.itemsPerGroup} proizvoda. Zatim prebroj sve proizvode.`
            : 'Dodaj svakom kupcu po jedan proizvod i ponavljaj dok ne podijeliš sve proizvode ravnomjerno.'}
        </p>
      )}

      <div className="grouping-activity__actions">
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
