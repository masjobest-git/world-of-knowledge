import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { LIBRARY_QUESTS } from '../src/constants/libraryQuests.js'
import {
  OBJECTS,
  getObjectTarget,
  getObjectPrompt,
  getObjectLayout,
  isObjectFound,
  canCheckObject,
} from '../src/utils/objectWorkshop.js'

const quests = LIBRARY_QUESTS.filter(
  ({ stall }) => stall === 'everyday-objects',
)

test('all ten object lessons preserve the authoritative catalog and answers', () => {
  const server = JSON.parse(
    readFileSync(
      new URL(
        '../../server/game/data/library_activities.json',
        import.meta.url,
      ),
      'utf8',
    ),
  ).filter(({ topic }) => topic === 'everyday-objects')
  assert.deepEqual(
    quests.map(({ activity }) => getObjectTarget(activity)),
    [
      'book',
      'pencil',
      'chair',
      'table',
      'door',
      'window',
      'bag',
      'cup',
      'ball',
      'bed',
    ],
  )
  for (const [index, { id, activity }] of quests.entries()) {
    assert.equal(id, server[index].id)
    assert.deepEqual(activity.options, server[index].options)
    assert.equal(activity.correctIndex, server[index].activity.correctIndex)
  }
})

test('every cabinet item has a translation and independent illustration', () => {
  assert.equal(Object.keys(OBJECTS).length, 11)
  assert.deepEqual(
    new Set(Object.keys(OBJECTS)),
    new Set(quests.flatMap(({ activity }) => activity.options)),
  )
  for (const [word, translation] of Object.entries(OBJECTS)) {
    assert.ok(translation)
    assert.ok(
      existsSync(
        new URL(
          `../src/assets/scenes/library/objects/items/${word}.webp`,
          import.meta.url,
        ),
      ),
      word,
    )
  }
})

test('finding a wrong object cannot advance any lesson', () => {
  for (const { activity } of quests) {
    for (const word of Object.keys(OBJECTS)) {
      assert.equal(
        isObjectFound(activity, word),
        word === getObjectTarget(activity),
      )
      for (let answer = 0; answer < 3; answer++) {
        assert.equal(
          canCheckObject(activity, word, answer),
          word === getObjectTarget(activity),
        )
      }
    }
  }
})

test('final answer indices reject missing or invalid values', () => {
  for (const { activity } of quests) {
    for (const index of [null, undefined, -1, 3, '1', 1.5, true, NaN]) {
      assert.equal(
        canCheckObject(activity, getObjectTarget(activity), index),
        false,
      )
    }
    for (const invalid of [
      null,
      undefined,
      '',
      'constructor',
      'toString',
      'unknown',
    ]) {
      assert.equal(isObjectFound(activity, invalid), false)
    }
  }
})

test('English instructions teach the name and then test recall', () => {
  for (const { activity } of quests) {
    const target = getObjectTarget(activity)
    assert.equal(getObjectPrompt(activity, 'discover'), `This is a ${target}.`)
    assert.equal(getObjectPrompt(activity, 'find'), `Find the ${target}!`)
    assert.equal(getObjectPrompt(activity, 'match'), 'What is this object?')
  }
})

test('all ten missions have different search layouts and target positions', () => {
  const layouts = quests.map(({ activity, position }) =>
    getObjectLayout(activity, position),
  )
  assert.equal(
    new Set(layouts.map((layout) => JSON.stringify(layout))).size,
    10,
  )
  assert.equal(
    new Set(
      layouts.map((layout, index) =>
        layout.indexOf(getObjectTarget(quests[index].activity)),
      ),
    ).size,
    10,
  )
  for (const layout of layouts) {
    assert.equal(layout.length, 12)
    assert.deepEqual(new Set(layout), new Set([...Object.keys(OBJECTS), null]))
  }
})

test('search reshuffles the discovered object and stays stable during selection and matching', () => {
  for (const { activity, position } of quests) {
    const target = getObjectTarget(activity)
    const discovery = getObjectLayout(activity, position, true)
    const search = getObjectLayout(activity, position)
    assert.notEqual(discovery.indexOf(target), search.indexOf(target))
    assert.deepEqual(search, getObjectLayout(activity, position, false))
    assert.deepEqual(
      new Set(discovery),
      new Set([...Object.keys(OBJECTS), null]),
    )
  }
})
