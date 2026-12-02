import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GARDEN_QUESTS } from '../src/constants/gardenQuests.js'
import { answerGuestGarden } from '../src/utils/gardenProgress.js'
import {
  getPlantLesson,
  getPlantStage,
  isPlantAnswer,
} from '../src/utils/plantWorkshop.js'

const plants = GARDEN_QUESTS.filter((quest) => quest.topic === 'plants')

test('plant activities preserve each authoritative option and answer index', () => {
  const catalog = JSON.parse(
    readFileSync(
      new URL('../../server/game/data/garden_activities.json', import.meta.url),
      'utf8',
    ),
  )
  assert.deepEqual(
    plants,
    catalog.filter((quest) => quest.topic === 'plants'),
  )
  for (const quest of plants) {
    const lesson = getPlantLesson(quest)
    assert.deepEqual(
      lesson.options.map((option) => option.label),
      quest.options,
    )
    assert.deepEqual(
      lesson.options.map((option) => option.answer),
      [0, 1, 2],
    )
    assert.equal(new Set(lesson.options.map((option) => option.icon)).size, 3)
  }
})

test('growth advances only after correct confirmed answers and remains consistent between missions', () => {
  let completed = []
  for (const quest of plants) {
    assert.equal(getPlantStage(quest.position, false), quest.position - 1)
    for (const option of getPlantLesson(quest).options) {
      const result = answerGuestGarden(quest.id, option.answer, completed)
      assert.equal(
        getPlantStage(quest.position, result.correct),
        quest.position - (result.correct ? 0 : 1),
      )
    }
    completed = answerGuestGarden(
      quest.id,
      quest.activity.correctIndex,
      completed,
    ).completedIds
    assert.equal(getPlantStage(quest.position, true), completed.length)
    assert.equal(
      answerGuestGarden(quest.id, quest.activity.correctIndex, completed)
        .newlyCompleted,
      false,
    )
  }
  assert.equal(completed.length, 10)
})

test('invalid drag and click answers and invalid lesson stages are rejected', () => {
  for (const invalid of [
    null,
    undefined,
    false,
    true,
    '',
    '2',
    -1,
    3,
    1.5,
    NaN,
  ])
    assert.equal(isPlantAnswer(invalid), false)
  for (const answer of [0, 1, 2]) assert.equal(isPlantAnswer(answer), true)
  assert.throws(() => getPlantLesson(GARDEN_QUESTS[10]))
  assert.throws(() => getPlantStage(0, false))
  assert.throws(() => getPlantStage(11, true))
  assert.throws(() => getPlantStage(1, 'false'))
})

test('all task illustrations and greenhouse are valid WebP files', () => {
  const icons = new Set(
    plants.flatMap((quest) =>
      getPlantLesson(quest).options.map((option) => option.icon),
    ),
  )
  assert.equal(icons.size, 13)
  for (const name of ['greenhouse', ...icons]) {
    const resource = readFileSync(
      new URL(
        `../src/assets/scenes/garden/plants/${name}.webp`,
        import.meta.url,
      ),
    )
    assert.equal(resource.subarray(8, 12).toString(), 'WEBP')
    assert.ok(resource.length > 1000)
  }
})

test('plant mission identifiers and answer indices stay compatible with saved progress', () => {
  assert.deepEqual(
    plants.map((quest) => quest.id),
    Array.from({ length: 10 }, (_, index) => `garden-plants-${index + 1}`),
  )
  assert.deepEqual(
    plants.map((quest) => quest.activity.correctIndex),
    [2, 1, 0, 2, 1, 0, 2, 1, 0, 2],
  )
  assert.equal(getPlantLesson(plants[0]).options[2].icon, 'rake')
})
