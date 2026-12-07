import test from 'node:test'
import assert from 'node:assert/strict'
import { MARKET_QUESTS } from '../src/constants/marketQuests.js'
import { canAddPracticeMoney } from '../src/utils/practiceAid.js'
import { isMoneyCorrect } from '../src/utils/questProgress.js'

const quests = MARKET_QUESTS.filter((quest) => quest.topic === 'money')

function targetFor(activity) {
  return activity.type === 'change'
    ? activity.paid - activity.price
    : activity.price
}

test('all ten money quests can be completed with guided denominations', () => {
  assert.equal(quests.length, 10)
  for (const { activity } of quests) {
    const selected = []
    const target = targetFor(activity)
    for (let amount = 0; amount < target; amount += 100) {
      assert.equal(canAddPracticeMoney(activity, selected, 100, true), true)
      selected.push(100)
    }
    assert.equal(isMoneyCorrect(activity, selected.length * 100), true)
    for (const value of activity.denominations) {
      assert.equal(canAddPracticeMoney(activity, selected, value, true), false)
    }
  }
})

test('money help prevents overpayment and allows recovery in every quest', () => {
  for (const { activity } of quests) {
    const target = targetFor(activity)
    const selected = Array(target / 100).fill(100)
    assert.equal(canAddPracticeMoney(activity, selected, 100, false), true)
    selected.push(100)
    assert.equal(canAddPracticeMoney(activity, selected, 100, true), false)
    selected.pop()
    selected.pop()
    assert.equal(canAddPracticeMoney(activity, selected, 100, true), true)
    assert.equal(canAddPracticeMoney(activity, selected, 200, true), false)
  }
})

test('money selection rejects unknown denominations and limits token count', () => {
  for (const { activity } of quests) {
    assert.equal(canAddPracticeMoney(activity, [], 50, false), false)
    assert.equal(
      canAddPracticeMoney(activity, Array(20).fill(100), 100, false),
      false,
    )
  }
})
