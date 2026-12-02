const ANIMALS = {
  dog: 'pas',
  cat: 'mačka',
  bird: 'ptica',
  fish: 'riba',
  rabbit: 'zec',
  horse: 'konj',
  cow: 'krava',
  bear: 'medvjed',
  frog: 'žaba',
  duck: 'patka',
  sheep: 'ovca',
}

export function getAnimalLesson(activity) {
  const options = activity.options.map((word) => ({
    word,
    translation: ANIMALS[word],
  }))
  return { target: options[activity.correctIndex], options }
}

export function isAnimalSelection(activity, index) {
  return (
    Number.isInteger(index) && index >= 0 && index < activity.options.length
  )
}

export function isAnimalFound(activity, index) {
  return isAnimalSelection(activity, index) && index === activity.correctIndex
}

export function canCheckAnimal(activity, found, selected) {
  return isAnimalFound(activity, found) && isAnimalSelection(activity, selected)
}

export function getAnimalPrompt(activity, phase) {
  const { target } = getAnimalLesson(activity)
  if (phase === 'discover') return `This is a ${target.word}.`
  if (phase === 'find') return `Find the ${target.word}!`
  return 'What is this animal?'
}
