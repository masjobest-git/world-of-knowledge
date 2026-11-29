import { useState } from 'react'

import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'

import { isActivityCorrect } from '../../utils/questProgress.js'

import './MoneyActivity.css'

function formatMoney(cents) {
  return `${(cents / 100).toLocaleString('sr-Latn-ME', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`
}

export default function MoneyActivity({ activity, onComplete }) {
  const [selected, setSelected] = useState([])
  const [feedback, setFeedback] = useState('')
  const [showHelp, setShowHelp] = useState(false)
  const [completed, setCompleted] = useState(false)

  const isChange = activity.type === 'change'

  const amount = selected.reduce((sum, value) => sum + value, 0)

  function addMoney(value) {
    if (
      completed ||
      !activity.denominations.includes(value) ||
      selected.length >= 20
    ) {
      return
    }

    setSelected((previous) => [...previous, value])
    setFeedback('')
  }

  function removeMoney(index) {
    if (completed) {
      return
    }

    setSelected((previous) =>
      previous.filter((_, itemIndex) => itemIndex !== index),
    )

    setFeedback('')
  }

  function checkAnswer() {
    if (completed) {
      return
    }

    if (isActivityCorrect(activity, amount)) {
      setCompleted(true)
      setShowHelp(false)
      setFeedback(
        isChange
          ? 'Bravo! Vratio si tačan kusur!'
          : 'Bravo! Uspješno si platio porudžbinu!',
      )
      return
    }

    setFeedback(
      isChange
        ? 'Pokušaj ponovo. Provjeri koliko novca treba vratiti.'
        : 'Pokušaj ponovo. Provjeri cijenu porudžbine.',
    )
  }

  function resetActivity() {
    setSelected([])
    setFeedback('')
    setShowHelp(false)
    setCompleted(false)
  }

  return (
    <section className="money-activity">
      <div className="money-activity__receipt">
        <span className="money-activity__receipt-icon">🛒</span>

        <div>
          <h3>Porudžbina</h3>
          <p>Cijena: {formatMoney(activity.price)}</p>

          {isChange && <p>Kupac je dao: {formatMoney(activity.paid)}</p>}
        </div>
      </div>

      <div className="money-activity__workspace">
        <div className="money-activity__wallet">
          <h3>{isChange ? 'Kasa' : 'Tvoj novčanik'}</h3>

          <div className="money-activity__denominations">
            {activity.denominations.map((value) => (
              <button
                key={value}
                type="button"
                className={`money-token ${
                  value <= 200 ? 'money-token--coin' : 'money-token--note'
                }`}
                disabled={completed || selected.length >= 20}
                onClick={() => addMoney(value)}
                aria-label={`Dodaj ${formatMoney(value)}`}
              >
                {value / 100} €
              </button>
            ))}
          </div>
        </div>

        <div className="money-activity__payment">
          <h3>{isChange ? 'Kusur za kupca' : 'Tvoje plaćanje'}</h3>

          <div className="money-activity__selected">
            {selected.map((value, index) => (
              <button
                key={index}
                type="button"
                className={`money-token ${
                  value <= 200 ? 'money-token--coin' : 'money-token--note'
                }`}
                disabled={completed}
                onClick={() => removeMoney(index)}
                aria-label={`Ukloni ${formatMoney(value)}`}
              >
                {value / 100} €
              </button>
            ))}

            {selected.length === 0 && <p>Izaberi novac.</p>}
          </div>

          <strong>Ukupno: {formatMoney(amount)}</strong>
        </div>
      </div>

      <div
        className={`money-activity__feedback ${completed ? 'is-correct' : ''}`}
        role="status"
      >
        {feedback}
      </div>

      {showHelp && !completed && (
        <p className="money-activity__help">
          {isChange
            ? 'Od novca koji je kupac dao oduzmi cijenu porudžbine.'
            : 'Sabiraj vrijednosti novčića i novčanica dok ne dobiješ cijenu porudžbine.'}
        </p>
      )}

      <div className="money-activity__actions">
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
