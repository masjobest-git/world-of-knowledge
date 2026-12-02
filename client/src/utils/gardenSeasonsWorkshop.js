const LESSONS = [
  ['Buđenje prirode', ['autumn', 'spring', 'winter'], 'spring', null],
  ['Najtoplije doba', ['summer', 'winter', 'autumn'], 'summer', null],
  ['Lišće mijenja boju', ['spring', 'summer', 'autumn'], 'autumn', null],
  ['Najhladnije doba', ['spring', 'winter', 'summer'], 'winter', null],
  ['Poslije zime', ['spring', 'autumn', 'summer'], 'spring', 'winter'],
  ['Ljetnja oprema', ['winter', 'autumn', 'summer'], 'summer', 'spring'],
  ['Šumski plodovi', ['winter', 'autumn', 'spring'], 'autumn', 'summer'],
  ['Snješko', ['winter', 'summer', 'spring'], 'winter', 'autumn'],
  ['Najduži dani', ['day-short', 'day-equal', 'day-long'], 'day-long', null],
  ['Krug godišnjih doba', ['ten', 'four', 'two'], 'four', null],
]

export function getGardenSeasonsLesson(quest) {
  if (quest?.topic !== 'seasons' || !Number.isInteger(quest.position))
    return null
  const lesson = LESSONS[quest.position - 1]
  if (!lesson) return null
  const [title, icons, demonstration, starter] = lesson
  return { title, icons, demonstration, starter }
}

export function readSeasonsDrop(value) {
  return typeof value === 'string' && /^[012]$/.test(value)
    ? Number(value)
    : null
}

const seasonOrder = ['spring', 'summer', 'autumn', 'winter']

export function getSeasonsPanorama(position, solved) {
  if (!Number.isInteger(position) || position < 1 || position > 10) return []
  if (position === 10)
    return solved ? [...seasonOrder, 'magic-tree'] : ['spring']
  const current = position === 9 ? 'summer' : seasonOrder[(position - 1) % 4]
  const previous = position === 9 ? 'winter' : seasonOrder[(position + 2) % 4]
  return solved ? [previous, current] : [previous]
}
