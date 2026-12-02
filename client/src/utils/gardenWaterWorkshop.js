const LESSONS = [
  ['Bezbjedna pitka voda', ['glass', 'pond', 'sea'], 'glass'],
  ['Voda i led', ['sand', 'soil', 'ice'], 'ice'],
  ['Topljenje leda', ['salt', 'liquid', 'stone'], 'liquid'],
  ['Isparavanje', ['steam', 'stone', 'sand'], 'steam'],
  ['Odakle dolazi kiša?', ['soil', 'tree', 'rain'], 'rain'],
  ['Kretanje vode', ['up', 'downhill', 'uphill'], 'downhill'],
  ['Štedimo vodu', ['tap', 'window', 'book'], 'tap'],
  ['Čista rijeka', ['eye', 'shadow', 'waste'], 'waste'],
  ['Voda i biljke', ['glasssoil', 'watering', 'potcolor'], 'watering'],
  ['Slatka i slana voda', ['sea', 'rainwater', 'glass'], 'sea'],
]

export function getGardenWaterLesson(quest) {
  if (quest?.topic !== 'water' || !Number.isInteger(quest.position)) return null
  const lesson = LESSONS[quest.position - 1]
  if (!lesson) return null
  const [title, icons, demonstration] = lesson
  return { title, icons, demonstration }
}

export function readWaterDrop(value) {
  return typeof value === 'string' && /^[012]$/.test(value)
    ? Number(value)
    : null
}
