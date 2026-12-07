const titles = [
  'Pripremi zemlju',
  'Posij sjeme',
  'Prekrij sjeme',
  'Zalij zemlju',
  'Obezbijedi svjetlost',
  'Otkrij korijen',
  'Otkrij listove',
  'Pomozi oprašivanju',
  'Sačekaj sazrijevanje',
  'Uberi paradajz',
]

const icons = [
  ['water', 'basket', 'rake'],
  ['soil', 'seed', 'leaf'],
  ['cover', 'root', 'leaf'],
  ['seed', 'cultivator', 'water'],
  ['basket', 'sun', 'trowel'],
  ['root', 'leaf', 'fruit'],
  ['root', 'seed', 'leaf'],
  ['rake', 'bee', 'basket'],
  ['fruit', 'leaf', 'root'],
  ['root', 'rake', 'basket'],
]

export function getPlantLesson(quest) {
  if (
    quest?.topic !== 'plants' ||
    !Number.isInteger(quest.position) ||
    quest.position < 1 ||
    quest.position > 10 ||
    quest.options?.length !== 3
  ) {
    throw new Error('Invalid plant lesson.')
  }
  const index = quest.position - 1
  return {
    title: titles[index],
    direction: 'Izaberi radnju pa dodirni gredicu ili pritisni Primijeni.',
    options: quest.options.map((label, answer) => ({
      label,
      answer,
      icon: icons[index][answer],
    })),
  }
}

export function getPlantStage(position, solved) {
  if (
    !Number.isInteger(position) ||
    position < 1 ||
    position > 10 ||
    typeof solved !== 'boolean'
  )
    throw new Error('Invalid plant stage.')
  return position - (solved ? 0 : 1)
}

export function isPlantAnswer(answer) {
  return Number.isInteger(answer) && answer >= 0 && answer < 3
}
