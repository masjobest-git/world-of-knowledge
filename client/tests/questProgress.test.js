import test from 'node:test'
import assert from 'node:assert/strict'

import { MARKET_QUESTS, MARKET_STALLS } from '../src/constants/marketQuests.js'

import {
  getCurrentQuest,
  completeQuest,
  getStallProgress,
  isStallUnlocked,
  isActivityCorrect,
} from '../src/utils/questProgress.js'

test('contains 30 educational quests', () => {
  assert.equal(MARKET_QUESTS.length, 30)
})

test('contains unique quest identifiers', () => {
  const ids = MARKET_QUESTS.map((quest) => quest.id)

  assert.equal(new Set(ids).size, 30)
})

test('contains ten quests per stall', () => {
  for (const stall of MARKET_STALLS) {
    const progress = getStallProgress(MARKET_QUESTS, stall.id)

    assert.equal(progress.total, 10)
  }
})

test('starts with the first counting quest', () => {
  assert.equal(getCurrentQuest(MARKET_QUESTS).id, 'counting-1')
})

test('prevents skipping quests', () => {
  assert.deepEqual(completeQuest(MARKET_QUESTS, 'counting-5'), [])
})

test('unlocks the next quest at the same stall', () => {
  const completed = completeQuest(MARKET_QUESTS, 'counting-1')

  const next = getCurrentQuest(MARKET_QUESTS, completed)

  assert.equal(next.id, 'counting-2')
  assert.equal(next.stall, 'fruit')
})

test('prevents duplicate completion', () => {
  assert.deepEqual(completeQuest(MARKET_QUESTS, 'counting-1', ['counting-1']), [
    'counting-1',
  ])
})

test('rejects unknown quests', () => {
  assert.deepEqual(completeQuest(MARKET_QUESTS, 'unknown'), [])
})

test('unlocks only the first stall initially', () => {
  assert.equal(isStallUnlocked(MARKET_QUESTS, 'fruit'), true)

  assert.equal(isStallUnlocked(MARKET_QUESTS, 'vegetables'), false)

  assert.equal(isStallUnlocked(MARKET_QUESTS, 'orders'), false)
})

test('does not unlock addition after nine counting quests', () => {
  const completed = MARKET_QUESTS.slice(0, 9).map((quest) => quest.id)

  assert.equal(isStallUnlocked(MARKET_QUESTS, 'vegetables', completed), false)
})

test('unlocks addition after all ten counting quests', () => {
  const completed = MARKET_QUESTS.slice(0, 10).map((quest) => quest.id)

  assert.equal(isStallUnlocked(MARKET_QUESTS, 'vegetables', completed), true)

  assert.equal(getCurrentQuest(MARKET_QUESTS, completed).id, 'addition-1')
})

test('keeps subtraction locked until addition is completed', () => {
  const completed = MARKET_QUESTS.slice(0, 19).map((quest) => quest.id)

  assert.equal(isStallUnlocked(MARKET_QUESTS, 'orders', completed), false)
})

test('unlocks subtraction after twenty completed quests', () => {
  const completed = MARKET_QUESTS.slice(0, 20).map((quest) => quest.id)

  assert.equal(isStallUnlocked(MARKET_QUESTS, 'orders', completed), true)

  assert.equal(getCurrentQuest(MARKET_QUESTS, completed).id, 'subtraction-1')
})

test('calculates individual stall progress', () => {
  const progress = getStallProgress(MARKET_QUESTS, 'fruit', [
    'counting-1',
    'counting-2',
  ])

  assert.deepEqual(progress, {
    completed: 2,
    total: 10,
    isCompleted: false,
  })
})

test('detects a completed stall', () => {
  const completed = MARKET_QUESTS.slice(0, 10).map((quest) => quest.id)

  assert.equal(
    getStallProgress(MARKET_QUESTS, 'fruit', completed).isCompleted,
    true,
  )
})

test('detects a completed adventure', () => {
  const completed = MARKET_QUESTS.map((quest) => quest.id)

  assert.equal(getCurrentQuest(MARKET_QUESTS, completed), null)
})

test('does not mutate previous progress', () => {
  const previous = ['counting-1']

  const updated = completeQuest(MARKET_QUESTS, 'counting-2', previous)

  assert.deepEqual(previous, ['counting-1'])

  assert.deepEqual(updated, ['counting-1', 'counting-2'])
})

test('validates every correct activity result', () => {
  for (const quest of MARKET_QUESTS) {
    const activity = quest.activity

    const expected =
      activity.type === 'add-items'
        ? activity.initialCount + activity.requiredCount
        : activity.initialCount - activity.requiredCount

    assert.equal(isActivityCorrect(activity, expected), true)

    assert.equal(isActivityCorrect(activity, expected + 1), false)

    if (expected > 0) {
      assert.equal(isActivityCorrect(activity, expected - 1), false)
    }
  }
})

test('rejects invalid item counts', () => {
  const activity = MARKET_QUESTS[0].activity

  for (const count of [-1, 1.5, '1', null, NaN, Infinity]) {
    assert.equal(isActivityCorrect(activity, count), false)
  }
})

test('rejects unsupported activity types', () => {
  assert.equal(isActivityCorrect({ type: 'unknown' }, 3), false)

  assert.equal(isActivityCorrect(null, 3), false)
})

test('rejects unknown stalls', () => {
  assert.equal(isStallUnlocked(MARKET_QUESTS, 'unknown'), false)

  assert.deepEqual(getStallProgress(MARKET_QUESTS, 'unknown'), {
    completed: 0,
    total: 0,
    isCompleted: false,
  })
})
