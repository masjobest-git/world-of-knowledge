import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  BUILDING_POLICY,
  getUpgradeStatus,
  upgradeGuestBuilding,
} from '../src/utils/buildingUpgrades.js'
import { getGuestRewards, readRewardSummary } from '../src/utils/rewards.js'
import { upgradeBuilding } from '../src/services/api.js'

test('building rules match the server policy', () => {
  assert.deepEqual(
    BUILDING_POLICY,
    JSON.parse(
      readFileSync(
        new URL('../../server/game/data/building_policy.json', import.meta.url),
        'utf8',
      ),
    ),
  )
})

test('guest economy works for all market progress states', () => {
  for (let count = 0; count <= 60; count++) {
    let summary = getGuestRewards(count)
    for (const { level, required } of BUILDING_POLICY.levels) {
      assert.equal(
        getUpgradeStatus(summary, 'market', level),
        count >= required ? 'ready' : 'locked',
      )
      summary = upgradeGuestBuilding(summary, 'market', level)
    }
    assert.equal(summary.coins, count * 5 - summary.coinsSpent)
    assert.equal(summary.stars, count)
    assert.equal(getUpgradeStatus(summary, 'library', 1), 'locked')
    assert.equal(getUpgradeStatus(summary, 'garden', 1), 'locked')
  }
})

test('guest upgrades cannot skip, repeat or lose prior spending', () => {
  const initial = getGuestRewards(30)
  assert.equal(upgradeGuestBuilding(initial, 'market', 2), initial)
  const upgraded = upgradeGuestBuilding(initial, 'market', 1)
  assert.equal(upgradeGuestBuilding(upgraded, 'market', 1), upgraded)
  assert.equal(getGuestRewards(31, upgraded).coins, 130)
  assert.equal(getGuestRewards(31, upgraded).buildingLevels.market, 1)
  assert.equal(
    getUpgradeStatus({ ...initial, coins: 24 }, 'market', 1),
    'insufficient_coins',
  )
})

test('invalid city summaries are rejected', () => {
  const summary = getGuestRewards(10)
  for (const invalid of [
    { ...summary, coinsSpent: 5 },
    { ...summary, buildingLevels: { market: 4 } },
    { ...summary, areaCounts: { market: 9, library: 0, garden: 0 } },
  ])
    assert.throws(() => readRewardSummary(invalid))
})

test('upgrade request sends only a target level with CSRF', async (t) => {
  const initial = getGuestRewards(10)
  const updated = upgradeGuestBuilding(initial, 'market', 1)
  const oldDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { cookie: 'csrftoken=token' },
  })
  t.after(() => {
    if (oldDocument) Object.defineProperty(globalThis, 'document', oldDocument)
    else delete globalThis.document
  })
  const mock = t.mock.method(
    globalThis,
    'fetch',
    async (url) =>
      new Response(JSON.stringify(url.includes('/csrf/') ? {} : updated)),
  )
  assert.deepEqual(await upgradeBuilding('market', 1), updated)
  const [url, options] = mock.mock.calls[1].arguments
  assert.equal(url, '/api/city/buildings/market/upgrade/')
  assert.deepEqual(JSON.parse(options.body), { targetLevel: 1 })
  assert.equal(options.headers['X-CSRFToken'], 'token')
  await assert.rejects(upgradeBuilding('unknown', 1))
})
