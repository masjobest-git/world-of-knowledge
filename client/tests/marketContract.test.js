import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MARKET_QUESTS } from '../src/constants/marketQuests.js'

const serverActivities = JSON.parse(
  readFileSync(
    new URL('../../server/game/data/market_activities.json', import.meta.url),
    'utf8',
  ),
)

test('market activity definitions match the server in order and content', () => {
  assert.equal(serverActivities.length, 60)
  assert.deepEqual(
    MARKET_QUESTS.map(({ id, activity }) => ({ id, activity })),
    serverActivities,
  )
})
