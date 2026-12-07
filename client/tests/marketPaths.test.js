import test from 'node:test'
import assert from 'node:assert/strict'

import {
  MARKET_NODES,
  MARKET_CONNECTIONS,
  MARKET_ENTRANCES,
  MARKET_STALL_POSITIONS,
  INITIAL_MARKET_NODE,
} from '../src/constants/marketPaths.js'

import { MARKET_STALLS } from '../src/constants/marketQuests.js'

import { findPath } from '../src/utils/findPath.js'

test('contains six market entrances', () => {
  assert.equal(Object.keys(MARKET_ENTRANCES).length, 6)
})

test('contains positions for all market stalls', () => {
  for (const stall of MARKET_STALLS) {
    assert.ok(MARKET_STALL_POSITIONS[stall.id])
  }
})

test('uses valid market coordinates', () => {
  for (const { x, y } of Object.values(MARKET_NODES)) {
    assert.ok(x >= 0 && x <= 100)
    assert.ok(y >= 0 && y <= 100)
  }
})

test('connects only existing market nodes', () => {
  for (const [start, end] of MARKET_CONNECTIONS) {
    assert.ok(MARKET_NODES[start])
    assert.ok(MARKET_NODES[end])
  }
})

test('finds a path from the entrance to every stall', () => {
  for (const destination of Object.values(MARKET_ENTRANCES)) {
    const path = findPath(
      INITIAL_MARKET_NODE,
      destination,
      MARKET_NODES,
      MARKET_CONNECTIONS,
    )

    assert.equal(path[0], INITIAL_MARKET_NODE)
    assert.equal(path.at(-1), destination)
  }
})

test('supports movement between every market stall', () => {
  const entrances = Object.values(MARKET_ENTRANCES)

  for (const start of entrances) {
    for (const destination of entrances) {
      const path = findPath(
        start,
        destination,
        MARKET_NODES,
        MARKET_CONNECTIONS,
      )

      assert.equal(path[0], start)
      assert.equal(path.at(-1), destination)
    }
  }
})

test('uses only connected market path segments', () => {
  for (const destination of Object.values(MARKET_ENTRANCES)) {
    const path = findPath(
      INITIAL_MARKET_NODE,
      destination,
      MARKET_NODES,
      MARKET_CONNECTIONS,
    )

    for (let index = 1; index < path.length; index++) {
      const previous = path[index - 1]
      const current = path[index]

      const connected = MARKET_CONNECTIONS.some(
        ([start, end]) =>
          (start === previous && end === current) ||
          (end === previous && start === current),
      )

      assert.equal(connected, true)
    }
  }
})

test('rejects invalid market destinations', () => {
  assert.deepEqual(
    findPath(INITIAL_MARKET_NODE, 'unknown', MARKET_NODES, MARKET_CONNECTIONS),
    [],
  )
})
