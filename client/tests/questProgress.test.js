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

function completedBefore(count) {
  return MARKET_QUESTS.slice(0, count).map((quest) => quest.id)
}

test('contains sixty educational quests', () => {
  assert.equal(MARKET_QUESTS.length, 60)
})

test('contains six educational stalls', () => {
  assert.equal(MARKET_STALLS.length, 6)
})

test('contains unique quest identifiers', () => {
  const ids = MARKET_QUESTS.map((quest) => quest.id)

  assert.equal(new Set(ids).size, 60)
})

test('contains ten ordered quests per stall', () => {
  for (const stall of MARKET_STALLS) {
    const quests = MARKET_QUESTS.filter((quest) => quest.stall === stall.id)

    assert.equal(quests.length, 10)

    assert.deepEqual(
      quests.map((quest) => quest.position),
      Array.from({ length: 10 }, (_, index) => index + 1),
    )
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
  for (const [index, stall] of MARKET_STALLS.entries()) {
    assert.equal(isStallUnlocked(MARKET_QUESTS, stall.id), index === 0)
  }
})

test('keeps every next stall locked before ten completed quests', () => {
  for (let index = 1; index < MARKET_STALLS.length; index++) {
    assert.equal(
      isStallUnlocked(
        MARKET_QUESTS,
        MARKET_STALLS[index].id,
        completedBefore(index * 10 - 1),
      ),
      false,
    )
  }
})

test('unlocks every next stall after completing the previous topic', () => {
  for (let index = 1; index < MARKET_STALLS.length; index++) {
    const completed = completedBefore(index * 10)

    assert.equal(
      isStallUnlocked(MARKET_QUESTS, MARKET_STALLS[index].id, completed),
      true,
    )

    assert.equal(
      getCurrentQuest(MARKET_QUESTS, completed).stall,
      MARKET_STALLS[index].id,
    )
  }
})

test('calculates individual stall progress', () => {
  assert.deepEqual(
    getStallProgress(MARKET_QUESTS, 'fruit', ['counting-1', 'counting-2']),
    {
      completed: 2,
      total: 10,
      isCompleted: false,
    },
  )
})

test('detects completed stalls', () => {
  for (const [index, stall] of MARKET_STALLS.entries()) {
    assert.equal(
      getStallProgress(
        MARKET_QUESTS,
        stall.id,
        completedBefore((index + 1) * 10),
      ).isCompleted,
      true,
    )
  }
})

test('detects the completed market adventure', () => {
  assert.equal(getCurrentQuest(MARKET_QUESTS, completedBefore(60)), null)
})

test('does not mutate previous progress', () => {
  const previous = ['counting-1']

  const updated = completeQuest(MARKET_QUESTS, 'counting-2', previous)

  assert.deepEqual(previous, ['counting-1'])

  assert.deepEqual(updated, ['counting-1', 'counting-2'])
})

test('completes all sixty quests in sequence', () => {
  let completed = []

  for (const quest of MARKET_QUESTS) {
    completed = completeQuest(MARKET_QUESTS, quest.id, completed)
  }

  assert.equal(completed.length, 60)
  assert.equal(getCurrentQuest(MARKET_QUESTS, completed), null)
})

test('validates counting addition and subtraction', () => {
  for (const quest of MARKET_QUESTS.slice(0, 30)) {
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

test('validates all multiplication activities', () => {
  const quests = MARKET_QUESTS.filter(
    (quest) => quest.activity.type === 'multiply',
  )

  assert.equal(quests.length, 10)

  for (const { activity } of quests) {
    const groups = Array(activity.groups).fill(activity.itemsPerGroup)

    assert.equal(
      isActivityCorrect(activity, {
        groups,
        result: activity.totalItems,
      }),
      true,
    )
  }
})

test('rejects incorrect multiplication groups', () => {
  const activity = MARKET_QUESTS[30].activity

  assert.equal(
    isActivityCorrect(activity, {
      groups: [1, 3],
      result: 4,
    }),
    false,
  )
})

test('rejects incorrect multiplication totals', () => {
  const activity = MARKET_QUESTS[30].activity

  assert.equal(
    isActivityCorrect(activity, {
      groups: [2, 2],
      result: 5,
    }),
    false,
  )
})

test('validates all division activities', () => {
  const quests = MARKET_QUESTS.filter(
    (quest) => quest.activity.type === 'divide',
  )

  assert.equal(quests.length, 10)

  for (const { activity } of quests) {
    const itemsPerGroup = activity.totalItems / activity.groups

    assert.equal(
      isActivityCorrect(activity, {
        groups: Array(activity.groups).fill(itemsPerGroup),
        result: itemsPerGroup,
      }),
      true,
    )
  }
})

test('rejects unequal distribution', () => {
  const activity = MARKET_QUESTS[40].activity

  assert.equal(
    isActivityCorrect(activity, {
      groups: [1, 3],
      result: 2,
    }),
    false,
  )
})

test('rejects incomplete distribution', () => {
  const activity = MARKET_QUESTS[40].activity

  assert.equal(
    isActivityCorrect(activity, {
      groups: [1, 1],
      result: 1,
    }),
    false,
  )
})

test('rejects invalid grouping answers', () => {
  const activity = MARKET_QUESTS[30].activity

  const answers = [
    null,
    {},
    { groups: [2], result: 4 },
    { groups: [-1, 5], result: 4 },
    { groups: [2.5, 1.5], result: 4 },
    { groups: ['2', '2'], result: 4 },
  ]

  for (const answer of answers) {
    assert.equal(isActivityCorrect(activity, answer), false)
  }
})

test('validates all payment activities', () => {
  const quests = MARKET_QUESTS.filter(
    (quest) => quest.activity.type === 'payment',
  )

  assert.equal(quests.length, 5)

  for (const { activity } of quests) {
    assert.equal(isActivityCorrect(activity, activity.price), true)

    assert.equal(isActivityCorrect(activity, activity.price + 100), false)
  }
})

test('validates all change activities', () => {
  const quests = MARKET_QUESTS.filter(
    (quest) => quest.activity.type === 'change',
  )

  assert.equal(quests.length, 5)

  for (const { activity } of quests) {
    const expected = activity.paid - activity.price

    assert.equal(isActivityCorrect(activity, expected), true)

    assert.equal(isActivityCorrect(activity, expected + 100), false)
  }
})

test('rejects invalid numeric answers', () => {
  const activity = MARKET_QUESTS[0].activity

  for (const answer of [-1, 1.5, '1', null, NaN, Infinity]) {
    assert.equal(isActivityCorrect(activity, answer), false)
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
