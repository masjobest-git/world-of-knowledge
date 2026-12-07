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
  getGardenWeatherLesson,
  readWeatherDrop,
} from '../src/utils/gardenWeatherWorkshop.js'

const all = GARDEN_QUESTS.map((quest) => quest.id)
const weather = GARDEN_QUESTS.filter((quest) => quest.topic === 'weather')

test('weather preserves all ten correct answers and illustrated options', () => {
  assert.equal(weather.length, 10)
  for (const quest of weather) {
    const lesson = getGardenWeatherLesson(quest)
    assert.equal(new Set(lesson.icons).size, 3)
    assert.equal(
      lesson.demonstration,
      lesson.icons[quest.activity.correctIndex],
    )
    for (const name of [...lesson.icons, lesson.starter]) {
      assert.ok(
        existsSync(
          new URL(
            `../src/assets/scenes/garden/weather/${name}.svg`,
            import.meta.url,
          ),
        ),
      )
    }
  }
  assert.equal(getGardenWeatherLesson({ topic: 'water', position: 1 }), null)
  assert.equal(getGardenWeatherLesson({ topic: 'weather', position: 11 }), null)
})

test('weather unlocks only after thirty tasks and resumes or replays', () => {
  for (let count = 0; count < 30; count++)
    assert.equal(getGardenEntry('weather', all.slice(0, count)), null)
  for (let count = 30; count <= 40; count++)
    assert.equal(
      getGardenEntry('weather', all.slice(0, count)).id,
      all[30 + ((count - 30) % 10)],
    )
  assert.equal(getGardenEntry('seasons', all.slice(0, 40)).id, all[40])
  assert.throws(() => readGardenProgress([...all, 'unknown']))
})

test('weather preserves order, wrong answers and replay without new rewards', () => {
  let ids = all.slice(0, 30)
  for (const quest of weather) {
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
  assert.equal(ids.length, 40)
  assert.throws(() => answerGuestGarden(all[41], 0, ids))
})

test('weather drag rejects invalid payloads', () => {
  for (let i = 0; i < 3; i++) assert.equal(readWeatherDrop(String(i)), i)
  for (const bad of ['', '3', '-1', '01', ' 1', '1.0', null, undefined, 0])
    assert.equal(readWeatherDrop(bad), null)
})
