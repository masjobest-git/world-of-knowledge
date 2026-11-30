import test from 'node:test'
import assert from 'node:assert/strict'

import { MARKET_QUESTS, MARKET_STALLS } from '../src/constants/marketQuests.js'
import {
  completeQuest,
  getStallEntryQuest,
  getNextReplayQuest,
} from '../src/utils/questProgress.js'

function completedBefore(count) {
  return MARKET_QUESTS.slice(0, count).map((quest) => quest.id)
}

test('direct stall entry resumes current progress and reopens finished stalls', () => {
  for (let count = 0; count <= MARKET_QUESTS.length; count++) {
    const completed = completedBefore(count)

    for (const stall of MARKET_STALLS) {
      const quests = MARKET_QUESTS.filter((quest) => quest.stall === stall.id)
      const firstIndex = MARKET_QUESTS.indexOf(quests[0])
      const expected =
        count < firstIndex
          ? null
          : count >= firstIndex + quests.length
            ? quests[0]
            : MARKET_QUESTS[count]

      assert.equal(
        getStallEntryQuest(MARKET_QUESTS, stall.id, completed),
        expected,
      )
    }
  }
})

test('replaying a finished stall stays within that stall and keeps progress', () => {
  const completed = Object.freeze(completedBefore(MARKET_QUESTS.length))

  for (const stall of MARKET_STALLS) {
    const expected = MARKET_QUESTS.filter((quest) => quest.stall === stall.id)
    const visited = []
    let quest = getStallEntryQuest(MARKET_QUESTS, stall.id, completed)

    while (quest) {
      visited.push(quest)
      assert.equal(completeQuest(MARKET_QUESTS, quest.id, completed), completed)
      quest = getNextReplayQuest(MARKET_QUESTS, quest.id, completed)
    }

    assert.deepEqual(visited, expected)
  }
})

test('replay cannot advance to an incomplete quest or another stall', () => {
  const completed = completedBefore(15)

  for (const index of [9, 14, 15]) {
    assert.equal(
      getNextReplayQuest(MARKET_QUESTS, MARKET_QUESTS[index].id, completed),
      null,
    )
  }

  assert.equal(getNextReplayQuest(MARKET_QUESTS, 'unknown', completed), null)
  assert.equal(getStallEntryQuest(MARKET_QUESTS, 'unknown', completed), null)
})
