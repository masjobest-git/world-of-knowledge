import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { GARDEN_QUESTS } from '../src/constants/gardenQuests.js'
import {
  answerGuestGarden,
  getGardenEntry,
  readGardenProgress,
} from '../src/utils/gardenProgress.js'
import {
  getGardenEcologyLesson,
  readEcologyDrop,
} from '../src/utils/gardenEcologyWorkshop.js'

const all = GARDEN_QUESTS.map((quest) => quest.id)
const ecology = GARDEN_QUESTS.filter((quest) => quest.topic === 'ecology')

test('all ten ecology lessons use original questions and valid illustrations', () => {
  assert.equal(ecology.length, 10)
  assert.deepEqual(
    ecology.map((quest) => quest.activity.correctIndex),
    [1, 0, 2, 1, 0, 2, 1, 0, 2, 1],
  )
  for (const quest of ecology) {
    const lesson = getGardenEcologyLesson(quest)
    assert.equal(new Set(lesson.icons).size, 3)
    for (const name of [...lesson.icons, lesson.before, lesson.after]) {
      assert.ok(
        existsSync(
          new URL(
            `../src/assets/scenes/garden/ecology/${name}.svg`,
            import.meta.url,
          ),
        ),
      )
    }
  }
  assert.equal(getGardenEcologyLesson({ topic: 'weather', position: 1 }), null)
  assert.equal(getGardenEcologyLesson({ topic: 'ecology', position: 11 }), null)
})

test('ecology opens only after fifty tasks and resumes or replays', () => {
  for (let count = 0; count < 50; count++)
    assert.equal(getGardenEntry('ecology', all.slice(0, count)), null)
  for (let count = 50; count <= 60; count++)
    assert.equal(
      getGardenEntry('ecology', all.slice(0, count)).id,
      all[50 + ((count - 50) % 10)],
    )
  assert.deepEqual(readGardenProgress(all), all)
})

test('all ecology missions enforce order and replay earns no duplicate rewards', () => {
  let ids = all.slice(0, 50)
  assert.throws(() => answerGuestGarden(all[51], 0, ids))
  for (const quest of ecology) {
    for (let index = 0; index < 3; index++) {
      const result = answerGuestGarden(quest.id, index, ids)
      assert.equal(result.correct, index === quest.activity.correctIndex)
      assert.equal(
        result.completedIds.length,
        ids.length + Number(result.correct),
      )
    }
    ids = answerGuestGarden(
      quest.id,
      quest.activity.correctIndex,
      ids,
    ).completedIds
    assert.equal(
      answerGuestGarden(quest.id, quest.activity.correctIndex, ids)
        .newlyCompleted,
      false,
    )
  }
  assert.equal(ids.length, 60)
})

test('ecology drag only accepts valid option indices', () => {
  for (let i = 0; i < 3; i++) assert.equal(readEcologyDrop(String(i)), i)
  for (const bad of ['', '3', '-1', '01', ' 1', '1.0', null, undefined, 0])
    assert.equal(readEcologyDrop(bad), null)
})
