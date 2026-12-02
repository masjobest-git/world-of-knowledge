const LESSONS = [
  ['Sunčeva svjetlost', ['fog', 'sun', 'snow'], 'sun', 'sun'],
  ['Kiša i zaštita', ['umbrella', 'goggles', 'mitt'], 'umbrella', 'rain'],
  [
    'Mjerimo temperaturu',
    ['clock', 'ruler', 'thermometer'],
    'thermometer',
    'thermometer',
  ],
  ['Vjetar pokreće zastavu', ['silence', 'wind', 'shadow'], 'wind', 'flag'],
  ['Magla blizu tla', ['fog', 'smoke', 'sand'], 'fog', 'fog'],
  ['Snijeg iz oblaka', ['leaf', 'sand', 'snow'], 'snow', 'cloud'],
  ['Bezbjedno tokom grmljavine', ['water', 'house', 'tree'], 'house', 'storm'],
  [
    'Kako nastaje duga?',
    ['rainbow', 'night', 'underground'],
    'rainbow',
    'rain',
  ],
  [
    'Odjeća za hladno vrijeme',
    ['swimsuit', 'barefoot', 'coat'],
    'coat',
    'snow',
  ],
  [
    'Mala vremenska prognoza',
    ['pencil', 'forecast', 'shoes'],
    'forecast',
    'forecast',
  ],
]

export function getGardenWeatherLesson(quest) {
  if (quest?.topic !== 'weather' || !Number.isInteger(quest.position))
    return null
  const lesson = LESSONS[quest.position - 1]
  if (!lesson) return null
  const [title, icons, demonstration, starter] = lesson
  return { title, icons, demonstration, starter }
}

export function readWeatherDrop(value) {
  return typeof value === 'string' && /^[012]$/.test(value)
    ? Number(value)
    : null
}
