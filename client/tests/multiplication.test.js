import test from 'node:test'
import assert from 'node:assert/strict'
import { MARKET_QUESTS } from '../src/constants/marketQuests.js'
import {
  getArithmeticEquation,
  isArithmeticResultCorrect,
} from '../src/utils/arithmetic.js'
import { canChangePracticeGroup } from '../src/utils/practiceAid.js'

const quests = MARKET_QUESTS.filter((quest) => quest.topic === 'multiplication')

test('all ten multiplication quests accept the correct typed product', () => {
  assert.equal(quests.length, 10)
  for (const { activity } of quests) {
    const equation = getArithmeticEquation(activity)
    const expected = activity.groups * activity.itemsPerGroup
    assert.equal(isArithmeticResultCorrect(equation, String(expected)), true)
    assert.equal(
      isArithmeticResultCorrect(equation, String(expected + 1)),
      false,
    )
  }
})

test('multiplication help fills every basket to its target and leaves extras', () => {
  for (const { activity } of quests) {
    const groups = Array(activity.groups).fill(0)
    for (let index = 0; index < groups.length; index++) {
      while (groups[index] < activity.itemsPerGroup) {
        assert.equal(
          canChangePracticeGroup(activity, groups, index, 1, true),
          true,
        )
        groups[index]++
      }
      assert.equal(
        canChangePracticeGroup(activity, groups, index, 1, true),
        false,
      )
      assert.equal(
        canChangePracticeGroup(activity, groups, index, -1, true),
        false,
      )
    }
    assert.equal(
      groups.reduce((sum, value) => sum + value, 0),
      activity.totalItems,
    )
    assert.equal(activity.availableItems - activity.totalItems, 2)
  }
})

test('multiplication permits free grouping and guided recovery in every quest', () => {
  for (const { activity } of quests) {
    const groups = Array(activity.groups).fill(0)
    while (groups[0] < activity.availableItems) {
      assert.equal(canChangePracticeGroup(activity, groups, 0, 1, false), true)
      groups[0]++
    }
    assert.equal(canChangePracticeGroup(activity, groups, 1, 1, false), false)
    assert.equal(canChangePracticeGroup(activity, groups, 0, 1, true), false)
    while (groups[0] > activity.itemsPerGroup) {
      assert.equal(canChangePracticeGroup(activity, groups, 0, -1, true), true)
      groups[0]--
    }
    assert.equal(canChangePracticeGroup(activity, groups, 0, -1, true), false)
    assert.equal(canChangePracticeGroup(activity, groups, 0, -1, false), true)
    assert.equal(canChangePracticeGroup(activity, groups, 1, 1, true), true)
  }
})

test('division help only permits removal of items above the fair share', () => {
  const activity = { type: 'divide', groups: 3, totalItems: 12 }
  const groups = [5, 4, 3]
  assert.equal(canChangePracticeGroup(activity, groups, 0, -1, true), true)
  assert.equal(canChangePracticeGroup(activity, groups, 1, -1, true), false)
  assert.equal(canChangePracticeGroup(activity, groups, 2, -1, false), true)
})
