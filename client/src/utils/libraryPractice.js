const NUMBER_WORDS = [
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

export function numberValue(word) {
  if (/^\d+$/.test(word)) return Number(word)
  return NUMBER_WORDS.indexOf(word)
}

export function sentenceWords(sentence) {
  return sentence
    .toLowerCase()
    .replace(/[.!?]/g, '')
    .split(/\s+/)
    .filter(Boolean)
}

export function isSentenceBuilder(activity) {
  return (
    activity.topic === 'simple-sentences' &&
    activity.options.every((option) => sentenceWords(option).length > 1)
  )
}

export function getWordTiles(options) {
  const counts = new Map()
  for (const option of options) {
    const local = new Map()
    for (const word of sentenceWords(option))
      local.set(word, (local.get(word) ?? 0) + 1)
    for (const [word, count] of local)
      counts.set(word, Math.max(count, counts.get(word) ?? 0))
  }
  return [...counts]
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([word, count]) => Array(count).fill(word))
}

export function getSentenceAnswer(options, words) {
  return options.findIndex(
    (option) => sentenceWords(option).join(' ') === words.join(' '),
  )
}
