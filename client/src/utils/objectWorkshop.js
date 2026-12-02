export const OBJECTS = {
  book: 'knjiga',
  pencil: 'olovka',
  chair: 'stolica',
  table: 'sto',
  door: 'vrata',
  window: 'prozor',
  bag: 'torba',
  cup: 'šolja',
  ball: 'lopta',
  bed: 'krevet',
  pen: 'hemijska olovka',
}

export function getObjectTarget(activity) {
  return activity.options[activity.correctIndex]
}

export function getObjectPrompt(activity, phase) {
  const target = getObjectTarget(activity)
  if (phase === 'discover') return `This is a ${target}.`
  if (phase === 'find') return `Find the ${target}!`
  return 'What is this object?'
}

export function isObjectFound(activity, word) {
  return Object.hasOwn(OBJECTS, word) && word === getObjectTarget(activity)
}

export function canCheckObject(activity, found, answer) {
  return (
    isObjectFound(activity, found) &&
    Number.isInteger(answer) &&
    answer >= 0 &&
    answer < activity.options.length
  )
}

function shuffleSlots(items, seed) {
  const result = [...items]
  let state = seed >>> 0
  for (let index = result.length - 1; index > 0; index--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    const next = state % (index + 1)
    ;[result[index], result[next]] = [result[next], result[index]]
  }
  return result
}

export function getObjectLayout(activity, position, discovering = false) {
  const target = getObjectTarget(activity)
  const slots = shuffleSlots(
    Array.from({ length: 12 }, (_, index) => index),
    20261201,
  )
  const level = position - 1
  const targetSlot = slots[(level + (discovering ? 5 : 0)) % slots.length]
  const others = shuffleSlots(
    [...Object.keys(OBJECTS).filter((word) => word !== target), null],
    20261201 + position * 7919 + (discovering ? 13007 : 0),
  )
  others.splice(targetSlot, 0, target)
  return others
}
