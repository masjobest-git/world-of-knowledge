import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { LIBRARY_QUESTS } from '../src/constants/libraryQuests.js'
import {
  getSentenceLesson,
  getBuiltAnswer,
  getSentenceHint,
} from '../src/utils/sentenceWorkshop.js'
import { sentenceWords } from '../src/utils/libraryPractice.js'

const quests = LIBRARY_QUESTS.filter(
  ({ stall }) => stall === 'simple-sentences',
)

function idsFor(lesson, phrase) {
  const ids = []
  for (const word of sentenceWords(phrase)) {
    const tile = lesson.pool.find(
      (item) => item.word === word && !ids.includes(item.id),
    )
    assert.ok(tile, word)
    ids.push(tile.id)
  }
  return ids
}

test('all ten sentence lessons preserve the authoritative server options and answers', () => {
  const server = JSON.parse(
    readFileSync(
      new URL(
        '../../server/game/data/library_activities.json',
        import.meta.url,
      ),
      'utf8',
    ),
  ).filter(({ topic }) => topic === 'simple-sentences')
  assert.equal(quests.length, 10)
  assert.equal(server.length, 10)
  assert.deepEqual(
    quests.map((quest) => getSentenceLesson(quest).target),
    [
      'Hello!',
      'Thank you!',
      'Good morning!',
      'Goodbye!',
      'I have a book.',
      'I am happy.',
      'This is a cat.',
      'I like apples.',
      'How are you?',
      'Good night!',
    ],
  )
  for (const [index, quest] of quests.entries()) {
    assert.equal(quest.id, server[index].id)
    assert.deepEqual(quest.activity.options, server[index].options)
    assert.equal(
      quest.activity.correctIndex,
      server[index].activity.correctIndex,
    )
    assert.equal(quest.dialogue, server[index].prompt)
  }
})

test('every correct sentence maps back to its original answer index', () => {
  for (const quest of quests) {
    const lesson = getSentenceLesson(quest)
    assert.equal(
      getBuiltAnswer(lesson, idsFor(lesson, lesson.target)),
      quest.activity.correctIndex,
    )
    for (const [index, phrase] of lesson.phrases.entries()) {
      const ids = idsFor(lesson, phrase)
      assert.equal(
        getBuiltAnswer(lesson, ids),
        ids.length === lesson.words.length ? index : -1,
      )
    }
  }
})

test('word tiles are shuffled, stable and have unique identities', () => {
  for (const quest of quests) {
    const lesson = getSentenceLesson(quest)
    assert.deepEqual(lesson.pool, getSentenceLesson(quest).pool)
    assert.equal(
      new Set(lesson.pool.map(({ id }) => id)).size,
      lesson.pool.length,
    )
    assert.notDeepEqual(
      lesson.pool.slice(0, lesson.words.length).map(({ word }) => word),
      lesson.words,
    )
  }
})

test('invalid, repeated and incomplete selections are rejected', () => {
  for (const quest of quests) {
    const lesson = getSentenceLesson(quest)
    const ids = idsFor(lesson, lesson.target)
    for (const invalid of [
      null,
      undefined,
      {},
      [],
      ids.slice(0, -1),
      [...ids, 999],
      ids.map(() => -1),
      ids.map((id) => String(id)),
    ])
      assert.equal(getBuiltAnswer(lesson, invalid), -1)
    if (ids.length > 1) {
      assert.equal(getBuiltAnswer(lesson, Array(ids.length).fill(ids[0])), -1)
      assert.notEqual(
        getBuiltAnswer(lesson, [...ids].reverse()),
        quest.activity.correctIndex,
      )
    }
  }
})

test('help preserves correct prefixes and recovers from every wrong selection', () => {
  for (const quest of quests) {
    const lesson = getSentenceLesson(quest)
    const wrong = lesson.pool.find(({ word }) => word !== lesson.words[0])
    const recovery = getSentenceHint(lesson, [wrong.id])
    assert.deepEqual(recovery.prefix, [])
    assert.equal(
      lesson.pool.find(({ id }) => id === recovery.nextId).word,
      lesson.words[0],
    )
    let ids = []
    for (let index = 0; index < lesson.words.length; index++) {
      const { prefix, nextId } = getSentenceHint(lesson, ids)
      assert.deepEqual(prefix, ids)
      ids = [...prefix, nextId]
    }
    assert.equal(getBuiltAnswer(lesson, ids), quest.activity.correctIndex)
    assert.equal(getSentenceHint(lesson, ids).nextId, null)
  }
})
