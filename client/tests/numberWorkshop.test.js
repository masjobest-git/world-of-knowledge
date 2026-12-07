import test from 'node:test'
import assert from 'node:assert/strict'
import { LIBRARY_QUESTS } from '../src/constants/libraryQuests.js'
import { isActivityCorrect } from '../src/utils/questProgress.js'
import {
  canCheckNumber,
  canMoveBead,
  getBeadRows,
  getBeadTotal,
  getNumberLesson,
  moveNumberBead,
} from '../src/utils/numberWorkshop.js'

const quests = LIBRARY_QUESTS.filter((quest) => quest.stall === 'numbers')

test('all ten number lessons match the existing authoritative answer indices', () => {
  assert.equal(quests.length, 10)
  for (const [index, quest] of quests.entries()) {
    const lesson = getNumberLesson(quest.activity)
    assert.equal(lesson.target, index + 1)
    assert.equal(lesson.word, lesson.options[quest.activity.correctIndex])
    assert.equal(new Set(lesson.options).size, 3)
    assert.ok(lesson.options.every(Boolean))
    for (let choice = 0; choice < 3; choice++) {
      assert.equal(
        isActivityCorrect(quest.activity, choice),
        choice === quest.activity.correctIndex,
      )
    }
  }
})

test('all ten numbers fit two rows of five beads', () => {
  for (let number = 0; number <= 10; number++) {
    const rows = getBeadRows(number)
    assert.equal(getBeadTotal(rows), number)
    assert.ok(rows.every((count) => count >= 0 && count <= 5))
  }
})

test('guided counting reaches each number without overshooting', () => {
  for (let target = 1; target <= 10; target++) {
    let rows = [0, 0]
    for (let i = 0; i < target; i++)
      rows = moveNumberBead(rows, i < 5 ? 0 : 1, 1, target, true)
    assert.equal(getBeadTotal(rows), target)
    assert.equal(canMoveBead(rows, 0, 1, target, true), false)
    assert.equal(canMoveBead(rows, 1, -1, target, true), false)
  }
})

test('free counting and guided recovery respect row capacity and immutability', () => {
  const start = [5, 4]
  assert.equal(moveNumberBead(start, 0, 1, 3, false), start)
  assert.equal(moveNumberBead(start, -1, 1, 3, false), start)
  assert.equal(moveNumberBead(start, 1, 2, 3, false), start)
  const full = moveNumberBead(start, 1, 1, 3, false)
  assert.deepEqual(full, [5, 5])
  assert.deepEqual(start, [5, 4])
  let rows = full
  while (getBeadTotal(rows) > 3)
    rows = moveNumberBead(rows, rows[0] > 0 ? 0 : 1, -1, 3, true)
  assert.equal(getBeadTotal(rows), 3)
  assert.equal(moveNumberBead(rows, 1, -1, 3, true), rows)
})

test('final answer is available only after correct counting and valid choice', () => {
  for (const quest of quests) {
    const { target } = getNumberLesson(quest.activity)
    assert.equal(
      canCheckNumber(getBeadRows(target), target, quest.activity.correctIndex),
      true,
    )
    assert.equal(
      canCheckNumber(
        getBeadRows(target - 1),
        target,
        quest.activity.correctIndex,
      ),
      false,
    )
    for (const invalid of [null, -1, 3, '1', 1.5])
      assert.equal(canCheckNumber(getBeadRows(target), target, invalid), false)
  }
})
