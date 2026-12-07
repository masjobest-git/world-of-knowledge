import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { LIBRARY_QUESTS } from '../src/constants/libraryQuests.js'
import {
  canCheckAnimal,
  getAnimalLesson,
  getAnimalPrompt,
  isAnimalFound,
  isAnimalSelection,
} from '../src/utils/animalWorkshop.js'

const quests = LIBRARY_QUESTS.filter((quest) => quest.stall === 'animals')

test('all ten animal lessons preserve existing English answer choices', () => {
  assert.deepEqual(
    quests.map(({ activity }) => getAnimalLesson(activity).target.word),
    [
      'dog',
      'cat',
      'bird',
      'fish',
      'rabbit',
      'horse',
      'cow',
      'bear',
      'frog',
      'duck',
    ],
  )
  for (const { activity } of quests) {
    const { target, options } = getAnimalLesson(activity)
    assert.equal(target, options[activity.correctIndex])
    assert.deepEqual(
      options.map(({ word }) => word),
      activity.options,
    )
    assert.equal(new Set(options.map(({ word }) => word)).size, 3)
    assert.ok(options.every(({ translation }) => translation))
  }
})

test('every animal option has an existing or new illustration', () => {
  const words = new Set(quests.flatMap(({ activity }) => activity.options))
  assert.equal(words.size, 11)
  for (const word of words) {
    const dir = ['dog', 'cat', 'fish'].includes(word) ? 'workshop' : 'animals'
    assert.ok(
      existsSync(
        new URL(
          `../src/assets/scenes/library/${dir}/objects/${word}.webp`,
          import.meta.url,
        ),
      ),
      word,
    )
  }
})

test('correct visual identification is required before final checking', () => {
  for (const { activity } of quests) {
    for (let found = 0; found < 3; found++) {
      assert.equal(
        isAnimalFound(activity, found),
        found === activity.correctIndex,
      )
      for (let selected = 0; selected < 3; selected++) {
        assert.equal(
          canCheckAnimal(activity, found, selected),
          found === activity.correctIndex,
        )
      }
    }
  }
})

test('animal lessons reject invalid selections', () => {
  for (const { activity } of quests) {
    for (const index of [null, undefined, -1, 3, '1', 1.5, true, NaN]) {
      assert.equal(isAnimalSelection(activity, index), false)
      assert.equal(isAnimalFound(activity, index), false)
      assert.equal(
        canCheckAnimal(activity, activity.correctIndex, index),
        false,
      )
    }
  }
})

test('English instructions reveal the name during learning but not written recall', () => {
  for (const { activity } of quests) {
    const { target } = getAnimalLesson(activity)
    assert.equal(
      getAnimalPrompt(activity, 'discover'),
      `This is a ${target.word}.`,
    )
    assert.equal(getAnimalPrompt(activity, 'find'), `Find the ${target.word}!`)
    assert.equal(getAnimalPrompt(activity, 'match'), 'What is this animal?')
  }
})
