import test from 'node:test'
import assert from 'node:assert/strict'
import { MARKET_QUESTS } from '../src/constants/marketQuests.js'
import {
  getArithmeticEquation,
  isArithmeticResultCorrect,
} from '../src/utils/arithmetic.js'
import { canChangePracticeGroup } from '../src/utils/practiceAid.js'

const quests = MARKET_QUESTS.filter((quest) => quest.topic === 'division')

test('all ten division quests accept the correct share per buyer', () => {
  assert.equal(quests.length, 10)
  for (const { activity } of quests) {
    const equation = getArithmeticEquation(activity)
    const share = activity.totalItems / activity.groups
    assert.equal(Number.isInteger(share), true)
    assert.equal(equation.result, share)
    assert.equal(isArithmeticResultCorrect(equation, String(share)), true)
    assert.equal(isArithmeticResultCorrect(equation, String(share + 1)), false)
  }
})

test('guided division distributes every apple without exceeding the fair share', () => {
  for (const { activity } of quests) {
    const groups = Array(activity.groups).fill(0)
    const share = activity.totalItems / activity.groups
    for (let index = 0; index < groups.length; index++) {
      while (groups[index] < share) {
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
    assert.equal(activity.availableItems, activity.totalItems)
  }
})

test('free division allows redistribution and guided recovery in every quest', () => {
  for (const { activity } of quests) {
    const groups = Array(activity.groups).fill(0)
    const share = activity.totalItems / activity.groups
    while (groups[0] < activity.totalItems) {
      assert.equal(canChangePracticeGroup(activity, groups, 0, 1, false), true)
      groups[0]++
    }
    assert.equal(canChangePracticeGroup(activity, groups, 1, 1, false), false)
    while (groups[0] > share) {
      assert.equal(canChangePracticeGroup(activity, groups, 0, -1, true), true)
      groups[0]--
    }
    assert.equal(canChangePracticeGroup(activity, groups, 0, -1, true), false)
    assert.equal(canChangePracticeGroup(activity, groups, 0, -1, false), true)
    assert.equal(canChangePracticeGroup(activity, groups, 1, 1, true), true)
  }
})
