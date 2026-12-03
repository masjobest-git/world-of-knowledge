import test from 'node:test'
import assert from 'node:assert/strict'
import {
  claimGuestDaily,
  guestDailyStatus,
  localChallengeDay,
  readDailyStatus,
  readGuestDaily,
  recordGuestDaily,
  GUEST_DAILY_KEY,
} from '../src/utils/dailyChallenges.js'
import { getGuestRewards, readRewardSummary } from '../src/utils/rewards.js'
import { upgradeGuestBuilding } from '../src/utils/buildingUpgrades.js'
import { claimDailyBonus, getDailyChallenges } from '../src/services/api.js'

const day = '2026-12-03'
function storage() {
  const values = new Map()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  }
}
function complete(store, date = day) {
  for (const area of ['market', 'library', 'garden'])
    recordGuestDaily(store, area, date)
}

test('daily date follows Podgorica midnight, including summer time', () => {
  assert.equal(
    localChallengeDay(new Date('2026-12-03T23:01:00Z')),
    '2026-12-04',
  )
  assert.equal(
    localChallengeDay(new Date('2026-07-03T22:01:00Z')),
    '2026-07-04',
  )
})

test('guest counts each area once and rejects invalid area', () => {
  const store = storage()
  assert.equal(recordGuestDaily(store, 'market', day).completedCount, 1)
  assert.equal(recordGuestDaily(store, 'market', day).completedCount, 1)
  assert.throws(() => recordGuestDaily(store, 'invalid', day))
  assert.throws(() => claimGuestDaily(store, day, day))
})

test('guest daily reward is claimed once and survives history reload', () => {
  const store = storage()
  complete(store)
  assert.equal(claimGuestDaily(store, day, day).awardedCoins, 15)
  assert.equal(claimGuestDaily(store, day, day).awardedCoins, 0)
  assert.equal(guestDailyStatus(readGuestDaily(store), day).claimed, true)
})

test('new day resets daily completion and preserves old unclaimed rewards and streak', () => {
  const store = storage()
  complete(store)
  const tomorrow = '2026-12-04'
  const status = guestDailyStatus(readGuestDaily(store), tomorrow)
  assert.equal(status.completedCount, 0)
  assert.equal(status.streak, 1)
  assert.deepEqual(status.pendingDates, [day])
  complete(store, tomorrow)
  assert.equal(guestDailyStatus(readGuestDaily(store), tomorrow).streak, 2)
  assert.equal(claimGuestDaily(store, day, tomorrow).awardedCoins, 15)
  assert.equal(guestDailyStatus(readGuestDaily(store), '2026-12-06').streak, 0)
})

test('guest rejects malformed history, impossible dates and premature rewards', () => {
  const store = storage()
  assert.throws(() => recordGuestDaily(store, 'market', '2026-02-30'))
  assert.throws(() => claimGuestDaily(store, '2026-12-04', day))
  store.setItem(
    GUEST_DAILY_KEY,
    '{"2026-12-03":{"market":true,"library":false,"garden":false,"claimed":true}}',
  )
  assert.throws(() => readGuestDaily(store))
})

test('daily reward contract rejects invalid counters and inconsistent claims', () => {
  const status = guestDailyStatus({}, day)
  for (const patch of [
    { completedCount: 1 },
    { bonusCoins: 999 },
    { claimed: true },
    { pendingDates: [day] },
    { streak: -1 },
    { date: '2026-02-30' },
  ])
    assert.throws(() => readDailyStatus({ ...status, ...patch }))
})

test('daily bonuses survive ordinary progress and building spending without unlocking', () => {
  const initial = getGuestRewards(1)
  const bonus = { ...initial, coins: initial.coins + 15, dailyBonusCoins: 15 }
  assert.equal(readRewardSummary(bonus).coins, 20)
  assert.deepEqual(upgradeGuestBuilding(bonus, 'market', 1), bonus)
  const advanced = getGuestRewards(10, bonus)
  const upgraded = upgradeGuestBuilding(advanced, 'market', 1)
  assert.equal(upgraded.coins, 40)
  assert.equal(getGuestRewards(11, upgraded).coins, 45)
  assert.throws(() => readRewardSummary({ ...bonus, dailyBonusCoins: 14 }))
  assert.throws(() => readRewardSummary({ ...initial, coins: 20 }))
})

test('daily API loads authenticated status and claims only the selected date with CSRF', async (t) => {
  const store = storage()
  complete(store)
  const status = guestDailyStatus(readGuestDaily(store), day)
  const result = claimGuestDaily(store, day, day)
  const initial = getGuestRewards(3)
  const rewards = { ...initial, coins: 30, dailyBonusCoins: 15 }
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'document')
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { cookie: 'csrftoken=test-token' },
  })
  t.after(() => {
    if (saved) Object.defineProperty(globalThis, 'document', saved)
    else delete globalThis.document
  })
  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async (url) =>
      new Response(
        JSON.stringify(
          url.endsWith('/claim/')
            ? { ...result, rewards }
            : url.endsWith('/csrf/')
              ? {}
              : status,
        ),
      ),
  )
  assert.deepEqual(await getDailyChallenges(), status)
  assert.equal((await claimDailyBonus(day)).awardedCoins, 15)
  const [url, options] = fetchMock.mock.calls[2].arguments
  assert.equal(url, '/api/player/daily-challenges/claim/')
  assert.equal(options.credentials, 'same-origin')
  assert.equal(options.headers['X-CSRFToken'], 'test-token')
  assert.deepEqual(JSON.parse(options.body), { date: day })
})
