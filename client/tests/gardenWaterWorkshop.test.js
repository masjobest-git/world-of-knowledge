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
  getGardenWaterLesson,
  readWaterDrop,
} from '../src/utils/gardenWaterWorkshop.js'

const all = GARDEN_QUESTS.map((quest) => quest.id)
const water = GARDEN_QUESTS.filter((quest) => quest.topic === 'water')

test('water preserves ten original questions and all illustrated answers', () => {
  assert.equal(water.length, 10)
  for (const quest of water) {
    const lesson = getGardenWaterLesson(quest)
    assert.equal(lesson.icons.length, 3)
    assert.equal(new Set(lesson.icons).size, 3)
    assert.equal(
      lesson.demonstration,
      lesson.icons[quest.activity.correctIndex],
    )
    for (const icon of lesson.icons) {
      assert.ok(
        existsSync(
          new URL(
            `../src/assets/scenes/garden/water/${icon}.svg`,
            import.meta.url,
          ),
        ),
      )
    }
  }
  assert.equal(getGardenWaterLesson({ topic: 'plants', position: 1 }), null)
  assert.equal(getGardenWaterLesson({ topic: 'water', position: 11 }), null)
})

test('water opens only after the twentieth garden mission and resumes correctly', () => {
  for (let count = 0; count < 20; count++)
    assert.equal(getGardenEntry('water', all.slice(0, count)), null)
  for (let count = 20; count <= 30; count++)
    assert.equal(
      getGardenEntry('water', all.slice(0, count)).id,
      all[20 + ((count - 20) % 10)],
    )
  assert.equal(getGardenEntry('weather', all.slice(0, 30)).id, all[30])
  assert.throws(() => readGardenProgress([...all, 'unknown']))
})

test('each water answer preserves sequential completion and replay rewards', () => {
  let ids = all.slice(0, 20)
  for (const quest of water) {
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
  assert.equal(ids.length, 30)
  assert.throws(() => answerGuestGarden(all[31], 0, ids))
})

test('drag payload accepts only one valid answer index', () => {
  for (let index = 0; index < 3; index++)
    assert.equal(readWaterDrop(String(index)), index)
  for (const bad of ['', '3', '-1', '01', ' 1', '1.0', null, undefined, 0])
    assert.equal(readWaterDrop(bad), null)
})
