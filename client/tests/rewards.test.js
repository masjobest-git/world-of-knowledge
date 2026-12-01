import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  getGuestRewards,
  readRewardSummary,
  REWARD_POLICY,
} from '../src/utils/rewards.js'
import { getPlayerRewards } from '../src/services/api.js'

test('guest reward policy matches the authoritative server policy', () => {
  const policy = JSON.parse(
    readFileSync(
      new URL('../../server/game/data/reward_policy.json', import.meta.url),
      'utf8',
    ),
  )
  assert.deepEqual(REWARD_POLICY, policy)
})

test('guest rewards and milestones work for all market progress states', () => {
  for (let count = 0; count <= 60; count++) {
    const summary = getGuestRewards(count)
    assert.equal(summary.stars, count)
    assert.equal(summary.coins, count * 5)
    assert.equal(summary.level, 1 + Math.floor(count / 10))
    assert.equal(
      summary.achievementIds.length,
      [1, 10, 30, 60].filter((n) => count >= n).length,
    )
  }
})

test('invalid reward summaries are rejected', () => {
  const valid = getGuestRewards(1)
  for (const data of [
    null,
    {},
    { ...valid, stars: -1 },
    { ...valid, level: 0 },
    { ...valid, coins: '5' },
    { ...valid, achievementIds: ['x', 'x'] },
  ]) {
    assert.throws(() => readRewardSummary(data))
  }
  assert.deepEqual(readRewardSummary(valid), valid)
})

test('registered rewards are loaded from the authenticated server', async (t) => {
  const summary = getGuestRewards(10)
  const mock = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(JSON.stringify(summary)),
  )
  assert.deepEqual(await getPlayerRewards(), summary)
  const [url, options] = mock.mock.calls[0].arguments
  assert.equal(url, '/api/player/rewards/')
  assert.equal(options.credentials, 'same-origin')
})

test('server reward failures do not become zero rewards', async (t) => {
  t.mock.method(
    globalThis,
    'fetch',
    async () =>
      new Response(JSON.stringify({ error: 'Authentication required.' }), {
        status: 401,
      }),
  )
  await assert.rejects(getPlayerRewards(), { status: 401 })
})
