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
  getGardenSeasonsLesson,
  readSeasonsDrop,
} from '../src/utils/gardenSeasonsWorkshop.js'

const all = GARDEN_QUESTS.map((quest) => quest.id)
const seasons = GARDEN_QUESTS.filter((quest) => quest.topic === 'seasons')

test('seasons preserves all ten correct answers and illustrated options', () => {
  assert.equal(seasons.length, 10)
  for (const quest of seasons) {
    const lesson = getGardenSeasonsLesson(quest)
    assert.equal(new Set(lesson.icons).size, 3)
    assert.equal(
      lesson.demonstration,
      lesson.icons[quest.activity.correctIndex],
    )
    for (const name of [...lesson.icons, lesson.starter].filter(Boolean)) {
      assert.ok(
        ['svg', 'webp'].some((ext) =>
          existsSync(
            new URL(
              `../src/assets/scenes/garden/seasons/${name}.${ext}`,
              import.meta.url,
            ),
          ),
        ),
      )
    }
  }
  assert.equal(getGardenSeasonsLesson({ topic: 'water', position: 1 }), null)
  assert.equal(getGardenSeasonsLesson({ topic: 'seasons', position: 11 }), null)
})

test('seasons unlocks only after forty tasks and resumes or replays', () => {
  for (let count = 0; count < 40; count++)
    assert.equal(getGardenEntry('seasons', all.slice(0, count)), null)
  for (let count = 40; count <= 50; count++)
    assert.equal(
      getGardenEntry('seasons', all.slice(0, count)).id,
      all[40 + ((count - 40) % 10)],
    )
  assert.equal(getGardenEntry('ecology', all.slice(0, 50)).id, all[50])
  assert.throws(() => readGardenProgress([...all, 'unknown']))
})

test('seasons preserves order, wrong answers and replay without new rewards', () => {
  let ids = all.slice(0, 40)
  for (const quest of seasons) {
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
  assert.equal(ids.length, 50)
  assert.throws(() => answerGuestGarden(all[51], 0, ids))
})

test('seasons drag rejects invalid payloads', () => {
  for (let i = 0; i < 3; i++) assert.equal(readSeasonsDrop(String(i)), i)
  for (const bad of ['', '3', '-1', '01', ' 1', '1.0', null, undefined, 0])
    assert.equal(readSeasonsDrop(bad), null)
})
