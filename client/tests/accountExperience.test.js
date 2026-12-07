import assert from 'node:assert/strict'
import test from 'node:test'
import { accountExperience } from '../src/utils/accountExperience.js'

test('guardian enters only the parent portal even with stale guest state', () => {
  assert.equal(
    accountExperience({ id: 1, role: 'guardian' }, false),
    'guardian',
  )
  assert.equal(accountExperience({ id: 1, role: 'guardian' }, true), 'guardian')
})

test('child continues through the existing player experience', () => {
  assert.equal(accountExperience({ id: 2, role: 'player' }, false), 'player')
})

test('guest and public home remain available without an account', () => {
  assert.equal(accountExperience(null, true), 'guest')
  assert.equal(accountExperience(null, false), 'public')
})

test('staff and invalid roles cannot become players', () => {
  assert.equal(accountExperience({ role: 'staff' }, false), 'staff')
  assert.equal(accountExperience({ role: 'admin' }, true), 'blocked')
  assert.equal(accountExperience({ id: 3 }, false), 'blocked')
})
