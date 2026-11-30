import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getArithmeticEquation,
  isArithmeticResultCorrect,
} from '../src/utils/arithmetic.js'

test('counting does not display an equation', () => {
  assert.equal(
    getArithmeticEquation({
      type: 'add-items',
      initialCount: 0,
      requiredCount: 3,
    }),
    null,
  )
})

test('early addition requires a typed answer', () => {
  const equation = getArithmeticEquation({
    type: 'add-items',
    initialCount: 2,
    requiredCount: 3,
  })
  assert.deepEqual(equation, {
    left: 2,
    right: 3,
    symbol: '+',
    result: 5,
    requiresInput: true,
  })
  assert.equal(isArithmeticResultCorrect(equation, ''), false)
})

test('advanced addition requires the correct typed total', () => {
  const equation = getArithmeticEquation({
    type: 'add-items',
    initialCount: 3,
    requiredCount: 3,
  })
  assert.equal(equation.requiresInput, true)
  assert.equal(isArithmeticResultCorrect(equation, '6'), true)
  assert.equal(isArithmeticResultCorrect(equation, '5'), false)
})

test('subtraction represents remaining items', () => {
  const equation = getArithmeticEquation({
    type: 'remove-items',
    initialCount: 7,
    requiredCount: 3,
  })
  assert.deepEqual(equation, {
    left: 7,
    right: 3,
    symbol: '−',
    result: 4,
    requiresInput: true,
  })
  assert.equal(isArithmeticResultCorrect(equation, '4'), true)
})

test('multiplication represents equal groups', () => {
  const equation = getArithmeticEquation({
    type: 'multiply',
    groups: 3,
    itemsPerGroup: 4,
  })
  assert.deepEqual(equation, {
    left: 3,
    right: 4,
    symbol: '×',
    result: 12,
    requiresInput: true,
  })
  assert.equal(isArithmeticResultCorrect(equation, '12'), true)
})

test('division represents the share per buyer', () => {
  const equation = getArithmeticEquation({
    type: 'divide',
    totalItems: 12,
    groups: 3,
  })
  assert.deepEqual(equation, {
    left: 12,
    right: 3,
    symbol: '÷',
    result: 4,
    requiresInput: true,
  })
  assert.equal(isArithmeticResultCorrect(equation, '4'), true)
  assert.equal(isArithmeticResultCorrect(equation, '12'), false)
})

test('typed answers reject empty or invalid values', () => {
  const equation = { result: 4, requiresInput: true }
  for (const value of ['', ' ', '4.1', '4e0', '-4', null, 4]) {
    assert.equal(isArithmeticResultCorrect(equation, value), false)
  }
})

test('early subtraction requires typed input', () => {
  const equation = getArithmeticEquation({
    type: 'remove-items',
    initialCount: 2,
    requiredCount: 1,
  })
  assert.equal(equation.requiresInput, true)
  assert.equal(isArithmeticResultCorrect(equation, ''), false)
  assert.equal(isArithmeticResultCorrect(equation, '1'), true)
})
