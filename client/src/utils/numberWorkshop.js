import { numberValue } from './libraryPractice.js'

const WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
]

export function getNumberLesson(activity) {
  const options = activity.options.map(numberValue)
  const target = options[activity.correctIndex]
  return {
    target,
    word: WORDS[target],
    options: options.map((number) => WORDS[number]),
  }
}

export function getBeadTotal(rows) {
  return rows[0] + rows[1]
}

export function getBeadRows(total) {
  return [Math.min(total, 5), Math.max(0, total - 5)]
}

export function canMoveBead(rows, row, delta, target, guided) {
  if (![0, 1].includes(row) || ![-1, 1].includes(delta)) return false
  const next = rows[row] + delta
  if (next < 0 || next > 5) return false
  const total = getBeadTotal(rows)
  return !guided || (delta === 1 ? total < target : total > target)
}

export function moveNumberBead(rows, row, delta, target, guided) {
  if (!canMoveBead(rows, row, delta, target, guided)) return rows
  return rows.map((value, index) => (index === row ? value + delta : value))
}

export function canCheckNumber(rows, target, selection) {
  return (
    getBeadTotal(rows) === target &&
    Number.isInteger(selection) &&
    selection >= 0 &&
    selection < 3
  )
}
