import { useState } from 'react'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'
import ActivityBasket from './ActivityBasket'
import ActivityItem from './ActivityItem'
import { isArithmeticResultCorrect } from '../../utils/arithmetic.js'
import {
  getPracticeAid,
  movePracticeItem,
  canChangePracticeGroup,
} from '../../utils/practiceAid.js'
import './ArithmeticPractice.css'

export default function ArithmeticPractice({
  activity,
  equation,
  onComplete,
  onValidate,
  pending,
}) {
  const [result, setResult] = useState('')
  const [feedback, setFeedback] = useState('')
  const [completed, setCompleted] = useState(false)
  const [help, setHelp] = useState(false)
  const [moved, setMoved] = useState(0)
  const [groups, setGroups] = useState(() =>
    Array(activity.groups ?? 0).fill(0),
  )
  const isAddition = activity.type === 'add-items'
  const isSubtraction = activity.type === 'remove-items'
  const isSingle = isAddition || isSubtraction
  const isMultiplication = activity.type === 'multiply'
  const aid = isSingle ? getPracticeAid(activity, moved, help) : null
  const used = groups.reduce((sum, value) => sum + value, 0)
  const remaining = isSingle
    ? aid.stock
    : (activity.availableItems ?? activity.totalItems) - used
  const groupTarget = isMultiplication
    ? activity.itemsPerGroup
    : activity.totalItems / activity.groups
  const groupMissing = groups.reduce(
    (sum, value) => sum + Math.max(0, groupTarget - value),
    0,
  )
  const groupExcess = groups.some((value) => value > groupTarget)

  async function checkAnswer(event) {
    event.preventDefault()
    if (pending) return
    if (completed) {
      onComplete()
      return
    }
    if (result.trim() === '') {
      setFeedback('Upiši rezultat.')
      return
    }
    const correct = await onValidate(
      Number(result),
      isArithmeticResultCorrect(equation, result),
    )
    if (correct === null) {
      setFeedback('Provjera nije uspjela. Pokušaj ponovo.')
      return
    }
    if (!correct) {
      setFeedback('Pokušaj ponovo. Korpa ti može pomoći.')
      return
    }
    setCompleted(true)
    setFeedback(
      `Bravo! ${equation.left} ${equation.symbol} ${equation.right} = ${equation.result}`,
    )
  }

  function reset() {
    setResult('')
    setFeedback('')
    setHelp(false)
    setMoved(0)
    setGroups(Array(activity.groups ?? 0).fill(0))
  }

  function moveItem(from, index) {
    if (completed) return
    setMoved((previous) =>
      movePracticeItem(activity, previous, help, from, index),
    )
  }

  function changeGroup(index, delta) {
    if (completed) return
    setGroups((previous) =>
      canChangePracticeGroup(activity, previous, index, delta, help)
        ? previous.map((value, i) => (i === index ? value + delta : value))
        : previous,
    )
  }

  function hint() {
    if (!help)
      return isSingle
        ? 'Koristi proizvode kao prstiće za računanje.'
        : 'Rasporedi proizvode ako ti je potrebna pomoć.'
    if (isSingle) {
      if (aid.excess)
        return isAddition
          ? 'Vrati označene proizvode na tezgu.'
          : 'Vrati označene proizvode u korpu.'
      if (aid.missing)
        return isAddition
          ? 'Dodaj označene proizvode u korpu.'
          : 'Izdvoji označene proizvode za kupca.'
      return 'Prebroj proizvode u korpi i upiši rezultat.'
    }
    if (groupExcess) return 'Ukloni višak iz grupa pa nastavi raspoređivanje.'
    if (groupMissing)
      return isMultiplication
        ? 'U svaku korpu stavi traženi broj proizvoda.'
        : 'Podijeli proizvode ravnomjerno.'
    return isMultiplication
      ? 'Prebroj sve proizvode i upiši rezultat.'
      : 'Prebroj proizvode u jednoj grupi i upiši rezultat.'
  }

  function itemClass(active, base = '') {
    return `${base}${help ? (active ? ' is-guided' : ' is-faded') : ''}`.trim()
  }

  return (
    <form className="arithmetic-practice" onSubmit={checkAnswer}>
      <div className="arithmetic-practice__workspace">
        <div className="arithmetic-practice__visual">
          {isSingle ? (
            <ActivityBasket>
              {Array.from({ length: aid.basket }, (_, index) => {
                const active = index >= aid.basket - aid.activeBasket
                return (
                  <button
                    key={index}
                    type="button"
                    className={
                      isSubtraction
                        ? itemClass(active, 'counting-activity__item')
                        : `counting-activity__item${help && active ? ' is-guided' : ''}`
                    }
                    disabled={pending || completed || !active}
                    aria-label={
                      isSubtraction
                        ? 'Izdvoji proizvod'
                        : 'Vrati dodati proizvod'
                    }
                    onClick={() => moveItem('basket', index)}
                  >
                    <ActivityItem item={activity.item} />
                  </button>
                )
              })}
            </ActivityBasket>
          ) : (
            <div className="arithmetic-practice__groups">
              {groups.map((quantity, index) => (
                <div className="arithmetic-practice__group" key={index}>
                  <strong>
                    {isMultiplication ? 'Korpa' : 'Kupac'} {index + 1}
                  </strong>
                  <ActivityBasket>
                    {Array.from({ length: quantity }, (_, itemIndex) => (
                      <ActivityItem key={itemIndex} item={activity.item} />
                    ))}
                  </ActivityBasket>
                  <div
                    className={`arithmetic-practice__group-controls${help ? ' is-guided' : ''}`}
                  >
                    <button
                      type="button"
                      disabled={
                        pending ||
                        completed ||
                        !canChangePracticeGroup(
                          activity,
                          groups,
                          index,
                          -1,
                          help,
                        )
                      }
                      onClick={() => changeGroup(index, -1)}
                      aria-label={`Ukloni proizvod iz grupe ${index + 1}`}
                    >
                      −
                    </button>
                    <button
                      type="button"
                      disabled={
                        pending ||
                        completed ||
                        !canChangePracticeGroup(
                          activity,
                          groups,
                          index,
                          1,
                          help,
                        )
                      }
                      onClick={() => changeGroup(index, 1)}
                      aria-label={`Dodaj proizvod u grupu ${index + 1}`}
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="arithmetic-practice__equation">
            <span>{equation.left}</span>
            <span>{equation.symbol}</span>
            <span>{equation.right}</span>
            <span>=</span>
            <input
              aria-label="Rezultat matematičke operacije"
              type="text"
              inputMode="numeric"
              maxLength={3}
              value={result}
              disabled={pending || completed}
              placeholder="?"
              onChange={(event) => {
                setResult(event.target.value.replace(/[^0-9]/g, ''))
                setFeedback('')
              }}
            />
          </div>
        </div>
        <section className="arithmetic-practice__answer">
          <h3>
            {isAddition
              ? 'Dodaj u korpu'
              : isSubtraction
                ? 'Proizvodi za kupca'
                : 'Proizvodi na raspolaganju'}
          </h3>
          <div className="arithmetic-practice__supplies">
            {Array.from({ length: remaining }, (_, index) => {
              if (!isSingle)
                return (
                  <span key={index} className={itemClass(index < groupMissing)}>
                    <ActivityItem item={activity.item} />
                  </span>
                )
              const active = index < aid.activeStock
              return (
                <button
                  key={index}
                  type="button"
                  className={itemClass(active)}
                  disabled={pending || completed || !active}
                  aria-label={
                    isAddition
                      ? 'Dodaj proizvod u korpu'
                      : 'Vrati proizvod u korpu'
                  }
                  onClick={() => moveItem('stock', index)}
                >
                  <ActivityItem item={activity.item} />
                </button>
              )
            })}
          </div>
          <p className="arithmetic-practice__caption" aria-live="polite">
            {hint()}
          </p>
        </section>
      </div>
      <div
        className={`arithmetic-practice__feedback${completed ? ' is-correct' : ''}`}
        role="status"
      >
        {feedback}
      </div>
      <div className="arithmetic-practice__actions counting-activity__actions">
        <GameButton
          type="button"
          variant="secondary"
          disabled={pending || completed}
          onClick={() => setHelp((value) => !value)}
        >
          {help ? 'Sakrij pomoć' : 'Pomoć'}
        </GameButton>
        <GameButton type="submit" variant="success" disabled={pending}>
          <GameIcon name="check" />
          {pending ? 'Provjera...' : completed ? 'Nastavi' : 'Provjeri'}
        </GameButton>
        <GameButton
          type="button"
          variant="secondary"
          disabled={pending || completed}
          onClick={reset}
        >
          Ponovi
        </GameButton>
      </div>
    </form>
  )
}
