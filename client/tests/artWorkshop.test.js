import test from 'node:test'
import assert from 'node:assert/strict'
import { LIBRARY_QUESTS } from '../src/constants/libraryQuests.js'
import {
  getArtLesson,
  isArtSelection,
  isArtCreationCorrect,
  canCheckArt,
  getArtHint,
} from '../src/utils/artWorkshop.js'

const quests = LIBRARY_QUESTS.filter((quest) => quest.stall === 'colors-shapes')

test('art workshop uses all ten existing server answer choices', () => {
  assert.deepEqual(
    quests.map((quest) => getArtLesson(quest.activity).word),
    [
      'red',
      'blue',
      'green',
      'yellow',
      'white',
      'black',
      'circle',
      'square',
      'triangle',
      'rectangle',
    ],
  )
  for (const { activity } of quests) {
    const lesson = getArtLesson(activity)
    assert.equal(lesson.word, activity.options[activity.correctIndex])
    assert.deepEqual(
      lesson.options.map((option) => option.word),
      activity.options,
    )
    assert.ok(lesson.translation)
    assert.equal(
      new Set(lesson.options.map((option) => `${option.shape}:${option.color}`))
        .size,
      3,
    )
  }
})

test('painting lessons use distinct pigments on the same shape', () => {
  for (const { activity } of quests.slice(0, 6)) {
    const lesson = getArtLesson(activity)
    assert.equal(lesson.kind, 'color')
    assert.ok(
      lesson.options.every(
        (option) =>
          option.shape === 'circle' && /^#[0-9a-f]{6}$/i.test(option.color),
      ),
    )
  }
})

test('shape lessons use distinct silhouettes in the same color', () => {
  for (const { activity } of quests.slice(6)) {
    const lesson = getArtLesson(activity)
    assert.equal(lesson.kind, 'shape')
    assert.equal(new Set(lesson.options.map((option) => option.color)).size, 1)
    assert.equal(new Set(lesson.options.map((option) => option.shape)).size, 3)
  }
})

test('every art lesson requires the correct creation before final checking', () => {
  for (const { activity } of quests) {
    for (let applied = 0; applied < 3; applied++) {
      assert.equal(
        isArtCreationCorrect(activity, applied),
        applied === activity.correctIndex,
      )
      for (let selected = 0; selected < 3; selected++)
        assert.equal(
          canCheckArt(activity, applied, selected),
          applied === activity.correctIndex,
        )
      assert.equal(
        getArtHint(activity, applied),
        applied === activity.correctIndex ? null : activity.correctIndex,
      )
    }
  }
})

test('art selections reject missing, nonnumeric and out-of-range values', () => {
  for (const { activity } of quests) {
    for (const value of [null, undefined, -1, 3, '1', 1.5, true, NaN]) {
      assert.equal(isArtSelection(activity, value), false)
      assert.equal(isArtCreationCorrect(activity, value), false)
      assert.equal(canCheckArt(activity, activity.correctIndex, value), false)
    }
  }
})
