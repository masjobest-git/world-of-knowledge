import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GARDEN_QUESTS } from '../src/constants/gardenQuests.js'
import {
  GARDEN_TOPICS,
  readGardenProgress,
  getGardenEntry,
  answerGuestGarden,
} from '../src/utils/gardenProgress.js'

test('garden contains six areas and sixty ordered tasks matching server catalog', () => {
  const server = JSON.parse(
    readFileSync(
      new URL('../../server/game/data/garden_activities.json', import.meta.url),
      'utf8',
    ),
  )
  assert.deepEqual(GARDEN_QUESTS, server)
  assert.equal(GARDEN_TOPICS.length, 6)
  assert.equal(new Set(GARDEN_QUESTS.map((quest) => quest.id)).size, 60)
  for (const topic of GARDEN_TOPICS) {
    assert.deepEqual(
      GARDEN_QUESTS.filter((quest) => quest.topic === topic.id).map(
        (quest) => quest.position,
      ),
      Array.from({ length: 10 }, (_, index) => index + 1),
    )
  }
})

test('all garden progress states reject skipping, duplicates and unknown ids', () => {
  const all = GARDEN_QUESTS.map((quest) => quest.id)
  for (let count = 0; count <= 60; count++)
    assert.deepEqual(
      readGardenProgress(all.slice(0, count)),
      all.slice(0, count),
    )
  for (const invalid of [
    null,
    ['unknown'],
    [all[1]],
    [all[0], all[0]],
    [...all, 'unknown'],
  ])
    assert.throws(() => readGardenProgress(invalid))
  assert.throws(() => answerGuestGarden(all[1], 0, []))
})

test('all active guest answers accept exactly one option and replay earns no new reward', () => {
  let ids = []
  for (const quest of GARDEN_QUESTS) {
    for (let answer = 0; answer < 3; answer++) {
      const result = answerGuestGarden(quest.id, answer, ids)
      assert.equal(result.correct, answer === quest.activity.correctIndex)
      assert.equal(
        result.completedIds.length,
        ids.length + (result.correct ? 1 : 0),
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
  assert.throws(() => answerGuestGarden('unknown', 0, ids))
})

test('first workshop resumes incomplete task and reopens at first task on replay', () => {
  const plantIds = GARDEN_QUESTS.slice(0, 10).map((quest) => quest.id)
  for (let count = 0; count <= 10; count++)
    assert.equal(
      getGardenEntry('plants', plantIds.slice(0, count)).id,
      plantIds[count % 10],
    )
  assert.equal(getGardenEntry('animals', plantIds).id, 'garden-animals-1')
  assert.equal(getGardenEntry('animals', plantIds.slice(0, 9)), null)
  assert.equal(getGardenEntry('water', plantIds), null)
  assert.equal(getGardenEntry('unknown', []), null)
})

test('invalid answers cannot change guest state', () => {
  const first = GARDEN_QUESTS[0].id
  for (const invalid of [null, true, '0', -1, 3, 1.5])
    assert.throws(() => answerGuestGarden(first, invalid, []))
})

test('animal workshop resumes, replays and keeps original answer indices', () => {
  const all = GARDEN_QUESTS.slice(0, 20).map((quest) => quest.id)
  for (let count = 10; count <= 20; count++)
    assert.equal(
      getGardenEntry('animals', all.slice(0, count)).id,
      all[10 + ((count - 10) % 10)],
    )
})
