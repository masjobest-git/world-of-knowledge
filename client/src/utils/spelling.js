export function isSpellingAnswer(answer) {
  return (
    typeof answer === 'string' &&
    answer.length <= 20 &&
    answer.trim() === answer &&
    /^[A-Z]+(?: [A-Z]+)*$/.test(answer)
  )
}

export function getSpellingSlots(word) {
  let index = 0
  return [...word].map((letter) => (letter === ' ' ? null : index++))
}

export function addSpellingTile(tiles, selected, index, limit) {
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= tiles.length ||
    selected.includes(index) ||
    selected.length >= limit
  )
    return selected
  return [...selected, index]
}

export function composeSpelling(word, tiles, selected) {
  const slots = getSpellingSlots(word)
  if (
    selected.length !== slots.filter((index) => index !== null).length ||
    new Set(selected).size !== selected.length ||
    selected.some(
      (index) => !Number.isInteger(index) || index < 0 || index >= tiles.length,
    )
  )
    return null
  return slots
    .map((index) => (index === null ? ' ' : tiles[selected[index]]))
    .join('')
}

export function nextSpellingHint(word, tiles, selected) {
  const expected = word.replaceAll(' ', '')
  const wrong = selected.findIndex(
    (index, position) => tiles[index] !== expected[position],
  )
  if (wrong !== -1) return { remove: wrong, add: -1 }
  return {
    remove: -1,
    add: tiles.findIndex(
      (letter, index) =>
        !selected.includes(index) && letter === expected[selected.length],
    ),
  }
}
