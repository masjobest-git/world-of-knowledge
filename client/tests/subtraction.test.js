import test from 'node:test'
import assert from 'node:assert/strict'
import { MARKET_QUESTS } from '../src/constants/marketQuests.js'
import {
  getArithmeticEquation,
  isArithmeticResultCorrect,
} from '../src/utils/arithmetic.js'
import { getPracticeAid, movePracticeItem } from '../src/utils/practiceAid.js'

const quests = MARKET_QUESTS.filter((quest) => quest.topic === 'subtraction')

test('all ten subtraction quests accept the correct typed result', () => {
  assert.equal(quests.length, 10)
  for (const { activity } of quests) {
    const equation = getArithmeticEquation(activity)
    const expected = activity.initialCount - activity.requiredCount
    assert.equal(isArithmeticResultCorrect(equation, String(expected)), true)
    assert.equal(
      isArithmeticResultCorrect(equation, String(expected + 1)),
      false,
    )
  }
})

test('subtraction help permits exactly the required removals in every quest', () => {
  for (const { activity } of quests) {
    let moved = 0
    for (let index = 0; index < activity.requiredCount; index++) {
      const aid = getPracticeAid(activity, moved, true)
      assert.equal(aid.activeBasket, activity.requiredCount - moved)
      assert.equal(movePracticeItem(activity, moved, true, 'basket', 0), moved)
      moved = movePracticeItem(activity, moved, true, 'basket', aid.basket - 1)
    }
    const aid = getPracticeAid(activity, moved, true)
    assert.equal(aid.activeBasket, 0)
    assert.equal(aid.basket, activity.initialCount - activity.requiredCount)
    assert.equal(movePracticeItem(activity, moved, true, 'basket', 0), moved)
  }
})

test('subtraction permits free removal and guided recovery in every quest', () => {
  for (const { activity } of quests) {
    let moved = 0
    for (let index = 0; index < activity.initialCount; index++) {
      moved = movePracticeItem(activity, moved, false, 'basket', 0)
    }
    assert.equal(moved, activity.initialCount)
    while (moved > activity.requiredCount) {
      const aid = getPracticeAid(activity, moved, true)
      assert.equal(aid.activeStock, moved - activity.requiredCount)
      const next = movePracticeItem(activity, moved, true, 'stock', 0)
      assert.equal(next, moved - 1)
      moved = next
    }
    assert.equal(getPracticeAid(activity, moved, true).activeStock, 0)
  }
})
