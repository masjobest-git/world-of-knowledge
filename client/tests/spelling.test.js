import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { LIBRARY_QUESTS } from '../src/constants/libraryQuests.js'
import {
  addSpellingTile,
  composeSpelling,
  getSpellingSlots,
  isSpellingAnswer,
  nextSpellingHint,
} from '../src/utils/spelling.js'
import { isActivityCorrect } from '../src/utils/questProgress.js'
import { submitLibraryAnswer, submitMarketAnswer } from '../src/services/api.js'

const quests = LIBRARY_QUESTS.filter(
  ({ activity }) => activity.type === 'spelling',
)

test('ten illustrated A to J words support guided spelling and exact word validation', () => {
  assert.equal(quests.length, 10)
  assert.equal(
    quests.map(({ activity }) => activity.word[0]).join(''),
    'ABCDEFGHIJ',
  )
  for (const { activity } of quests) {
    const { word, tiles, picture } = activity
    assert.ok(
      existsSync(
        new URL(
          `../src/assets/scenes/library/workshop/objects/${picture}.webp`,
          import.meta.url,
        ),
      ),
    )
    assert.deepEqual([...word.replaceAll(' ', '')].sort(), [...tiles].sort())
    let selected = []
    while (selected.length < tiles.length) {
      const hint = nextSpellingHint(word, tiles, selected)
      assert.ok(hint.add >= 0)
      selected = addSpellingTile(tiles, selected, hint.add, tiles.length)
    }
    assert.equal(composeSpelling(word, tiles, selected), word)
    assert.equal(
      isActivityCorrect(activity, composeSpelling(word, tiles, selected)),
      true,
    )
    assert.equal(nextSpellingHint(word, tiles, selected).add, -1)
    assert.equal(composeSpelling(word, tiles, selected.slice(0, -1)), null)
  }
})

test('repeated letters have separate tile identities and cannot be reused', () => {
  const { word, tiles } = quests[0].activity
  const selected = addSpellingTile(tiles, [], 0, 5)
  assert.equal(addSpellingTile(tiles, selected, 0, 5), selected)
  assert.equal(addSpellingTile(tiles, selected, -1, 5), selected)
  assert.equal(addSpellingTile(tiles, selected, 100, 5), selected)
  assert.equal(addSpellingTile(tiles, selected, 2, 1), selected)
  assert.equal(composeSpelling(word, tiles, [2, 0, 0, 3, 1]), null)
  assert.equal(composeSpelling(word, tiles, [2, 0, 4, 3, 1]), 'APPLE')
})

test('help corrects misplaced tiles and highlights the next available correct tile', () => {
  const { word, tiles } = quests[0].activity
  assert.deepEqual(nextSpellingHint(word, tiles, [0]), { add: -1, remove: 0 })
  assert.deepEqual(nextSpellingHint(word, tiles, [2, 0]), {
    add: 4,
    remove: -1,
  })
  assert.deepEqual(nextSpellingHint('A', tiles, []), { add: 2, remove: -1 })
})

test('multiword spelling preserves the space in ICE CREAM', () => {
  const { word, tiles } = quests[8].activity
  assert.deepEqual(getSpellingSlots(word), [0, 1, 2, null, 3, 4, 5, 6, 7])
  assert.equal(composeSpelling(word, tiles, [4, 0, 2, 7, 1, 5, 6, 3]), word)
  for (const invalid of [
    true,
    null,
    2,
    '',
    'APPLE\n',
    ' apple',
    'ICE  CREAM',
    'APPLE!',
    'A'.repeat(21),
  ])
    assert.equal(isSpellingAnswer(invalid), false)
  assert.equal(isSpellingAnswer(word), true)
})

test('spelling API sends a real word, rejects indices, preserves other answer types', async (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document')
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { cookie: 'csrftoken=token' },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'document', original)
    else delete globalThis.document
  })
  const mock = t.mock.method(
    globalThis,
    'fetch',
    async (url) =>
      new Response(
        JSON.stringify(
          url.includes('/csrf/')
            ? {}
            : { correct: false, newlyCompleted: false, completedIds: [] },
        ),
      ),
  )
  await submitLibraryAnswer('alphabet-1', 'APPLE')
  assert.deepEqual(JSON.parse(mock.mock.calls[1].arguments[1].body), {
    answer: 'APPLE',
  })
  await assert.rejects(submitLibraryAnswer('alphabet-1', 2))
  await assert.rejects(submitLibraryAnswer('alphabet-1', 'APPLE\n'))
  await assert.rejects(submitLibraryAnswer('numbers-1', 'ONE'))
  await assert.rejects(submitMarketAnswer('counting-1', 'ONE'))
  await submitLibraryAnswer('numbers-1', 0)
  assert.deepEqual(JSON.parse(mock.mock.calls[3].arguments[1].body), {
    answer: 0,
  })
  assert.equal(mock.mock.calls.length, 4)
})
