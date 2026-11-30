import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getPracticeAid,
  movePracticeItem,
  canChangePracticeGroup,
} from '../src/utils/practiceAid.js'

const addition = {
  type: 'add-items',
  initialCount: 2,
  requiredCount: 3,
  availableCount: 5,
}
const subtraction = {
  type: 'remove-items',
  initialCount: 7,
  requiredCount: 3,
  availableCount: 0,
}

test('all five carrots can be moved before help', () => {
  let moved = 0
  for (let i = 0; i < 5; i++)
    moved = movePracticeItem(addition, moved, false, 'stock', 0)
  assert.equal(moved, 5)
  assert.equal(getPracticeAid(addition, moved, false).basket, 7)
  assert.equal(movePracticeItem(addition, moved, false, 'stock', 0), 5)
})

test('help highlights only three of five carrots', () => {
  const aid = getPracticeAid(addition, 0, true)
  assert.equal(aid.stock, 5)
  assert.equal(aid.activeStock, 3)
  assert.equal(movePracticeItem(addition, 0, true, 'stock', 3), 0)
})

test('help updates after a carrot is moved', () => {
  const aid = getPracticeAid(addition, 1, true)
  assert.equal(aid.basket, 3)
  assert.equal(aid.activeStock, 2)
})

test('help stops adding at five and leaves extras visible', () => {
  const aid = getPracticeAid(addition, 3, true)
  assert.equal(aid.basket, 5)
  assert.equal(aid.stock, 2)
  assert.equal(aid.activeStock, 0)
  assert.equal(movePracticeItem(addition, 3, true, 'stock', 0), 3)
})

test('help allows undoing an excessive addition', () => {
  assert.equal(getPracticeAid(addition, 5, true).activeBasket, 2)
  assert.equal(movePracticeItem(addition, 5, true, 'basket', 6), 4)
  assert.equal(movePracticeItem(addition, 3, true, 'basket', 4), 3)
})

test('initial items are not removable in addition', () => {
  assert.equal(movePracticeItem(addition, 2, false, 'basket', 0), 2)
  assert.equal(movePracticeItem(addition, 2, false, 'basket', 3), 1)
})

test('subtraction permits free removal before help', () => {
  assert.equal(getPracticeAid(subtraction, 0, false).activeBasket, 7)
  assert.equal(movePracticeItem(subtraction, 0, false, 'basket', 0), 1)
})

test('guided subtraction permits only necessary removals', () => {
  assert.equal(getPracticeAid(subtraction, 0, true).activeBasket, 3)
  assert.equal(movePracticeItem(subtraction, 3, true, 'basket', 3), 3)
  assert.equal(getPracticeAid(subtraction, 3, true).basket, 4)
})

test('guided subtraction allows returning excess removed items', () => {
  assert.equal(getPracticeAid(subtraction, 5, true).activeStock, 2)
  assert.equal(movePracticeItem(subtraction, 5, true, 'stock', 0), 4)
})

test('grouping is free before help and restricted with help', () => {
  const activity = {
    type: 'multiply',
    groups: 2,
    itemsPerGroup: 3,
    totalItems: 6,
    availableItems: 8,
  }
  assert.equal(canChangePracticeGroup(activity, [3, 0], 0, 1, false), true)
  assert.equal(canChangePracticeGroup(activity, [3, 0], 0, 1, true), false)
  assert.equal(canChangePracticeGroup(activity, [4, 0], 0, -1, true), true)
  assert.equal(canChangePracticeGroup(activity, [4, 4], 0, 1, false), false)
})

test('division help limits each group to the fair share', () => {
  const activity = {
    type: 'divide',
    groups: 3,
    totalItems: 12,
    availableItems: 12,
  }
  assert.equal(canChangePracticeGroup(activity, [4, 0, 0], 0, 1, true), false)
  assert.equal(canChangePracticeGroup(activity, [4, 0, 0], 1, 1, true), true)
})
