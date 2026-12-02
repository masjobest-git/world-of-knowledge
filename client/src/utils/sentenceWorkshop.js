import {
  getSentenceAnswer,
  getWordTiles,
  sentenceWords,
} from './libraryPractice.js'

const contexts = [
  ['Pozdrav', 'Sretneš prijatelja. Pozdravi ga!', 'Zdravo!', 'friends'],
  ['Zahvalnost', 'Prijatelj ti pomaže. Zahvali mu!', 'Hvala!', 'friends'],
  [
    'Jutro',
    'Počinje novi dan. Pozdravi prijatelja!',
    'Dobro jutro!',
    'morning',
  ],
  [
    'Rastanak',
    'Vrijeme je za odlazak. Pozdravi prijatelja!',
    'Doviđenja!',
    'friends',
  ],
  ['Knjiga', 'Reci da imaš knjigu.', 'Imam knjigu.', 'book'],
  ['Sreća', 'Reci kako se osjećaš.', 'Srećan/srećna sam.', 'happy'],
  ['Mačka', 'Predstavi životinju na pozornici.', 'Ovo je mačka.', 'cat'],
  ['Jabuke', 'Reci šta voliš.', 'Volim jabuke.', 'apple'],
  ['Razgovor', 'Pitaj prijatelja kako je.', 'Kako si?', 'friends'],
  ['Noć', 'Vrijeme je za spavanje. Pozdravi prijatelja!', 'Laku noć!', 'night'],
]

export function getSentenceLesson(quest) {
  const [label, cue, translation, picture] = contexts[quest.position - 1]
  const { options, correctIndex } = quest.activity
  const phrases = quest.dialogue.includes('__')
    ? options.map((option) =>
        quest.dialogue.replace(/^Dopuni:\s*/, '').replace('__', option),
      )
    : options
  const target = phrases[correctIndex]
  const words = sentenceWords(target)
  const pool = getWordTiles(phrases).map((word, id) => ({ id, word }))
  let seed = quest.position * 97
  for (let index = pool.length - 1; index > 0; index--) {
    seed = (seed * 16807) % 2147483647
    const swap = seed % (index + 1)
    ;[pool[index], pool[swap]] = [pool[swap], pool[index]]
  }
  if (
    pool
      .slice(0, words.length)
      .map(({ word }) => word)
      .join(' ') === words.join(' ')
  ) {
    const other = pool.findIndex(({ word }) => word !== words[0])
    if (other > 0) pool.unshift(...pool.splice(other, 1))
  }
  return { label, cue, translation, picture, phrases, target, words, pool }
}

export function getBuiltAnswer(lesson, ids) {
  if (
    !Array.isArray(ids) ||
    ids.length !== lesson.words.length ||
    new Set(ids).size !== ids.length
  )
    return -1
  const words = ids.map(
    (id) => lesson.pool.find((tile) => tile.id === id)?.word,
  )
  if (words.some((word) => !word)) return -1
  return getSentenceAnswer(lesson.phrases, words)
}

export function getSentenceHint(lesson, ids) {
  const prefix = []
  for (const id of ids) {
    if (prefix.length >= lesson.words.length || prefix.includes(id)) break
    if (
      lesson.pool.find((tile) => tile.id === id)?.word !==
      lesson.words[prefix.length]
    )
      break
    prefix.push(id)
  }
  const next = lesson.pool.find(
    ({ id, word }) =>
      !prefix.includes(id) && word === lesson.words[prefix.length],
  )
  return { prefix, nextId: next?.id ?? null }
}
