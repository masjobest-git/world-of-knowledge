import test from 'node:test'
import assert from 'node:assert/strict'

import { findPath } from '../src/utils/findPath.js'
import {
  CITY_CONNECTIONS,
  BUILDING_ENTRANCES,
} from '../src/constants/cityPaths.js'

test('finds a path to the market', () => {
  const path = findPath('spawn', 'marketEntrance')

  assert.equal(path[0], 'spawn')
  assert.equal(path.at(-1), 'marketEntrance')
})

test('finds a path to every building', () => {
  for (const entrance of Object.values(BUILDING_ENTRANCES)) {
    const path = findPath('spawn', entrance)

    assert.ok(path.length > 0)
    assert.equal(path.at(-1), entrance)
  }
})

test('uses only connected path segments', () => {
  const path = findPath('marketEntrance', 'gardenEntrance')

  for (let index = 0; index < path.length - 1; index++) {
    const current = path[index]
    const next = path[index + 1]

    const connected = CITY_CONNECTIONS.some(
      ([first, second]) =>
        (first === current && second === next) ||
        (second === current && first === next),
    )

    assert.ok(connected)
  }
})

test('returns an empty path for invalid destinations', () => {
  assert.deepEqual(findPath('spawn', 'unknown'), [])
})

test('returns an empty path for invalid starting points', () => {
  assert.deepEqual(findPath('unknown', 'marketEntrance'), [])
})

test('handles identical starting and destination points', () => {
  assert.deepEqual(findPath('spawn', 'spawn'), ['spawn'])
})

test('supports movement between all buildings', () => {
  const entrances = Object.values(BUILDING_ENTRANCES)

  for (const start of entrances) {
    for (const destination of entrances) {
      const path = findPath(start, destination)

      assert.equal(path[0], start)
      assert.equal(path.at(-1), destination)
    }
  }
})
