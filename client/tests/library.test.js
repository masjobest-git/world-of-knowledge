import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  LIBRARY_QUESTS,
  LIBRARY_STALLS,
} from '../src/constants/libraryQuests.js'
import { LIBRARY_HOTSPOTS } from '../src/constants/libraryPaths.js'
import {
  getSentenceAnswer,
  getWordTiles,
  isSentenceBuilder,
  numberValue,
  sentenceWords,
} from '../src/utils/libraryPractice.js'
import {
  completeQuest,
  getStallEntryQuest,
  getNextReplayQuest,
  isActivityCorrect,
} from '../src/utils/questProgress.js'
import { getGuestRewards } from '../src/utils/rewards.js'
import { upgradeGuestBuilding } from '../src/utils/buildingUpgrades.js'
import { getLibraryProgress, submitLibraryAnswer } from '../src/services/api.js'
import { selectEnglishVoice } from '../src/utils/englishSpeech.js'

test('library content and guest answers match authoritative server catalog', () => {
  const server = JSON.parse(
    readFileSync(
      new URL(
        '../../server/game/data/library_activities.json',
        import.meta.url,
      ),
      'utf8',
    ),
  )
  assert.equal(LIBRARY_QUESTS.length, 60)
  assert.equal(LIBRARY_STALLS.length, 6)
  for (const [index, quest] of LIBRARY_QUESTS.entries()) {
    const { topic, ...activity } = quest.activity
    const entry = server[index]
    assert.equal(topic, quest.topic)
    assert.equal(quest.id, entry.id)
    assert.equal(quest.topic, entry.topic)
    assert.equal(quest.position, entry.position)
    assert.equal(quest.dialogue, entry.prompt)
    if (activity.type === 'spelling') {
      assert.deepEqual(activity, entry.activity)
      assert.equal(isActivityCorrect(activity, activity.word), true)
      for (const answer of [
        0,
        1,
        2,
        '',
        'WRONG',
        null,
        activity.word.toLowerCase(),
      ])
        assert.equal(isActivityCorrect(activity, answer), false)
    } else {
      const { options, ...rules } = activity
      assert.deepEqual(options, entry.options)
      assert.deepEqual(rules, entry.activity)
      for (const answer of [0, 1, 2, 3, -1, null, '1'])
        assert.equal(
          isActivityCorrect(activity, answer),
          answer === activity.correctIndex,
        )
    }
  }
})

test('all six clickable library corners fit inside the scene without overlap', () => {
  assert.deepEqual(
    Object.keys(LIBRARY_HOTSPOTS),
    LIBRARY_STALLS.map((stall) => stall.id),
  )
  const boxes = Object.values(LIBRARY_HOTSPOTS)
  for (const box of boxes) {
    assert.ok(box.x - box.width / 2 >= 0 && box.x + box.width / 2 <= 100)
    assert.ok(box.y - box.height / 2 >= 0 && box.y + box.height / 2 <= 100)
  }
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i],
        b = boxes[j]
      assert.ok(
        Math.abs(a.x - b.x) >= (a.width + b.width) / 2 ||
          Math.abs(a.y - b.y) >= (a.height + b.height) / 2,
      )
    }
})

test('all 61 library states preserve sequential unlocking and replay', () => {
  let completed = []
  for (let count = 0; count <= 60; count++) {
    for (const [i, stall] of LIBRARY_STALLS.entries()) {
      const entry = getStallEntryQuest(LIBRARY_QUESTS, stall.id, completed)
      if (count < i * 10) assert.equal(entry, null)
      else
        assert.equal(
          entry.id,
          LIBRARY_QUESTS[i * 10 + (count >= (i + 1) * 10 ? 0 : count - i * 10)]
            .id,
        )
      if (entry && completed.includes(entry.id)) {
        assert.equal(
          completeQuest(LIBRARY_QUESTS, entry.id, completed),
          completed,
        )
        assert.equal(
          getNextReplayQuest(LIBRARY_QUESTS, entry.id, completed)?.id,
          LIBRARY_QUESTS[i * 10 + 1].id,
        )
      }
    }
    if (count < 60)
      completed = completeQuest(
        LIBRARY_QUESTS,
        LIBRARY_QUESTS[count].id,
        completed,
      )
  }
})

test('guest library rewards preserve market progress and previous spending', () => {
  let rewards = upgradeGuestBuilding(getGuestRewards(30), 'market', 1)
  rewards = getGuestRewards(10, rewards, 'library')
  assert.deepEqual(rewards.areaCounts, { market: 30, library: 10, garden: 0 })
  assert.equal(rewards.coins, 175)
  rewards = upgradeGuestBuilding(rewards, 'library', 1)
  rewards = getGuestRewards(31, rewards, 'market')
  assert.equal(rewards.stars, 41)
  assert.equal(rewards.coins, 155)
  assert.equal(rewards.coinsSpent, 50)
  assert.deepEqual(rewards.buildingLevels, { market: 1, library: 1, garden: 0 })
})

test('English voice selection never falls back to a non-English voice', () => {
  assert.equal(
    selectEnglishVoice([
      { lang: 'hr-HR' },
      { lang: 'en-US' },
      { lang: 'en-GB' },
    ]).lang,
    'en-GB',
  )
  assert.equal(selectEnglishVoice([{ lang: 'en-US' }]).lang, 'en-US')
  assert.equal(selectEnglishVoice([{ lang: 'hr-HR' }]), null)
})

test('library progress and answers use the separate authenticated API', async (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document')
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { cookie: 'csrftoken=token' },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'document', original)
    else delete globalThis.document
  })
  const progress = { completedIds: ['alphabet-1'] }
  const result = { ...progress, correct: true, newlyCompleted: false }
  const mock = t.mock.method(
    globalThis,
    'fetch',
    async (url) =>
      new Response(
        JSON.stringify(
          url.includes('/csrf/')
            ? {}
            : url.includes('/progress/')
              ? progress
              : result,
        ),
      ),
  )
  assert.deepEqual(await getLibraryProgress(), progress.completedIds)
  assert.deepEqual(await submitLibraryAnswer('alphabet-1', 'APPLE'), result)
  assert.equal(mock.mock.calls[0].arguments[0], '/api/library/progress/')
  const [url, options] = mock.mock.calls[2].arguments
  assert.equal(url, '/api/library/quests/alphabet-1/complete/')
  assert.deepEqual(JSON.parse(options.body), { answer: 'APPLE' })
  assert.equal(options.headers['X-CSRFToken'], 'token')
  assert.equal(options.credentials, 'same-origin')
  await assert.rejects(submitLibraryAnswer('alphabet-1', 3))
  assert.equal(mock.mock.calls.length, 3)
})

test('number activities support all words and numeric options', () => {
  for (const { activity } of LIBRARY_QUESTS.filter(
    (quest) => quest.topic === 'numbers',
  )) {
    for (const option of activity.options)
      assert.ok(numberValue(option) >= 1 && numberValue(option) <= 11)
  }
  assert.equal(numberValue('seven'), 7)
  assert.equal(numberValue('unknown'), -1)
})

test('sentence tiles can construct every valid phrase and reject invalid order', () => {
  const builders = LIBRARY_QUESTS.filter(({ activity }) =>
    isSentenceBuilder(activity),
  )
  assert.ok(builders.length >= 3)
  for (const { activity } of builders) {
    const tiles = getWordTiles(activity.options)
    activity.options.forEach((option, index) => {
      const words = sentenceWords(option)
      const available = [...tiles]
      for (const word of words) {
        const i = available.indexOf(word)
        assert.ok(i >= 0)
        available.splice(i, 1)
      }
      assert.equal(getSentenceAnswer(activity.options, words), index)
    })
    assert.equal(
      getSentenceAnswer(activity.options, ['not', 'a', 'sentence']),
      -1,
    )
  }
  assert.equal(
    getSentenceAnswer(['I like apples.'], ['apples', 'like', 'i']),
    -1,
  )
  assert.deepEqual(getWordTiles(['I like it.', 'I like like it.']), [
    'i',
    'it',
    'like',
    'like',
  ])
})
