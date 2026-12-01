import { useState } from 'react'

import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'

import { isActivityCorrect } from '../../utils/questProgress.js'
import { canAddPracticeMoney } from '../../utils/practiceAid.js'

import './MoneyActivity.css'

function formatMoney(cents) {
  return `${(cents / 100).toLocaleString('sr-Latn-ME', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`
}

function MoneyToken({ value, disabled, onClick, label }) {
  const isCoin = value <= 200

  return (
    <button
      type="button"
      className={`money-token ${
        isCoin ? 'money-token--coin' : 'money-token--note'
      } money-token--${value}`}
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
    >
      {isCoin ? (
        <svg
          viewBox="0 0 100 100"
          className="money-token__graphic"
          aria-hidden="true"
        >
          <circle
            cx="50"
            cy="50"
            r="46"
            fill="var(--coin-outer)"
            stroke="var(--coin-edge)"
            strokeWidth="4"
          />

          <circle
            cx="50"
            cy="50"
            r="34"
            fill="var(--coin-inner)"
            stroke="var(--coin-edge)"
            strokeWidth="2"
          />

          {Array.from({ length: 12 }, (_, index) => (
            <text
              key={index}
              x={50 + Math.sin((index * Math.PI) / 6) * 40}
              y={53 + Math.cos((index * Math.PI) / 6) * 40}
              fontSize="8"
              textAnchor="middle"
              fill="var(--coin-edge)"
            >
              ★
            </text>
          ))}

          <text
            x="50"
            y="54"
            fontSize="34"
            fontWeight="900"
            textAnchor="middle"
            fill="var(--coin-text)"
          >
            {value / 100}
          </text>

          <text
            x="50"
            y="72"
            fontSize="13"
            fontWeight="800"
            textAnchor="middle"
            fill="var(--coin-text)"
          >
            EURO
          </text>
        </svg>
      ) : (
        <svg
          viewBox="0 0 160 82"
          className="money-token__graphic"
          aria-hidden="true"
        >
          <rect
            x="2"
            y="2"
            width="156"
            height="78"
            rx="6"
            fill="var(--note-background)"
            stroke="var(--note-dark)"
            strokeWidth="3"
          />

          <rect
            x="8"
            y="8"
            width="144"
            height="66"
            rx="3"
            fill="none"
            stroke="var(--note-dark)"
            strokeWidth="1"
            strokeDasharray="3 2"
          />

          <rect x="100" y="10" width="40" height="62" rx="4" fill="#ffffff50" />

          <path
            d="M105 65V37Q120 14 135 37V65Z"
            fill="var(--note-dark)"
            opacity="0.45"
          />

          <path
            d="M112 65V39Q120 25 128 39V65Z"
            fill="var(--note-background)"
          />

          <path
            d="M101 65H140M105 69H136"
            stroke="var(--note-dark)"
            strokeWidth="2"
          />

          <text
            x="18"
            y="20"
            fontSize="8"
            fontWeight="800"
            fill="var(--note-dark)"
          >
            SVIJET ZNANJA
          </text>

          <text
            x="18"
            y="53"
            fontSize="32"
            fontWeight="900"
            fill="var(--note-dark)"
          >
            {value / 100} €
          </text>

          <text
            x="18"
            y="66"
            fontSize="8"
            fontWeight="800"
            fill="var(--note-dark)"
          >
            NOVAC ZA IGRU
          </text>
        </svg>
      )}
    </button>
  )
}

export default function MoneyActivity({
  activity,
  onComplete,
  onValidate,
  pending,
}) {
  const [selected, setSelected] = useState([])
  const [feedback, setFeedback] = useState('')
  const [showHelp, setShowHelp] = useState(false)
  const [completed, setCompleted] = useState(false)

  const isChange = activity.type === 'change'

  const amount = selected.reduce((sum, value) => sum + value, 0)
  const target = isChange ? activity.paid - activity.price : activity.price

  function addMoney(value) {
    if (
      completed ||
      !canAddPracticeMoney(activity, selected, value, showHelp)
    ) {
      return
    }

    setSelected((previous) =>
      canAddPracticeMoney(activity, previous, value, showHelp)
        ? [...previous, value]
        : previous,
    )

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

  async function checkAnswer() {
    if (pending) return
    if (completed) {
      return
    }

    const correct = await onValidate(
      amount,
      isActivityCorrect(activity, amount),
    )
    if (correct === null) {
      setFeedback('Provjera nije uspjela. Pokušaj ponovo.')
      return
    }
    if (correct) {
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
        <svg
          viewBox="0 0 100 110"
          className="money-activity__receipt-icon"
          aria-hidden="true"
        >
          <path
            d="M15 5H85V100L75 94L65 100L55 94L45 100L35 94L25 100L15 94Z"
            fill="#fffdf3"
            stroke="#b98545"
            strokeWidth="3"
          />

          <path
            d="M29 23H71M29 36H71M29 49H59M29 62H71"
            stroke="#c6b494"
            strokeWidth="4"
            strokeLinecap="round"
          />

          <text
            x="50"
            y="86"
            fontSize="22"
            fontWeight="900"
            textAnchor="middle"
            fill="#8b6034"
          >
            €
          </text>
        </svg>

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
              <MoneyToken
                key={value}
                value={value}
                disabled={
                  pending ||
                  completed ||
                  !canAddPracticeMoney(activity, selected, value, showHelp)
                }
                onClick={() => addMoney(value)}
                label={`Dodaj ${formatMoney(value)}`}
              />
            ))}
          </div>
        </div>

        <div className="money-activity__payment">
          <h3>{isChange ? 'Kusur za kupca' : 'Tvoje plaćanje'}</h3>

          <div className="money-activity__selected">
            {selected.map((value, index) => (
              <MoneyToken
                key={index}
                value={value}
                disabled={pending || completed}
                onClick={() => removeMoney(index)}
                label={`Ukloni ${formatMoney(value)}`}
              />
            ))}

            {selected.length === 0 && (
              <p>
                {isChange
                  ? 'Izaberi novac iz kase.'
                  : 'Izaberi novac iz novčanika.'}
              </p>
            )}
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
          {amount > target
            ? 'Ukloni višak novca.'
            : amount === target
              ? 'Odlično! Provjeri odgovor.'
              : isChange
                ? 'Od novca koji je kupac dao oduzmi cijenu porudžbine.'
                : 'Sabiraj vrijednosti novčića i novčanica do cijene porudžbine.'}
        </p>
      )}

      <div className="money-activity__actions">
        <GameButton
          variant="secondary"
          disabled={pending || completed}
          onClick={() => setShowHelp((previous) => !previous)}
        >
          {showHelp ? 'Sakrij pomoć' : 'Pomoć'}
        </GameButton>

        <GameButton
          variant="success"
          disabled={pending}
          onClick={completed ? onComplete : checkAnswer}
        >
          <GameIcon name="check" />

          {pending ? 'Provjera...' : completed ? 'Nastavi' : 'Provjeri'}
        </GameButton>

        <GameButton
          variant="secondary"
          disabled={pending || completed}
          onClick={resetActivity}
        >
          Ponovi
        </GameButton>
      </div>
    </section>
  )
}
