import test from 'node:test'
import assert from 'node:assert/strict'
import { getAvatarSelection, saveAvatarSelection } from '../src/services/api.js'

test('avatar API uses existing session and CSRF helpers', async (t) => {
  const calls = []
  const selection = { avatar: 'boy', companion: 'cat' }
  const originalDocument = Object.getOwnPropertyDescriptor(
    globalThis,
    'document',
  )
  const originalFetch = globalThis.fetch
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { cookie: 'csrftoken=avatar-test-token' },
  })
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options })
    return { ok: true, json: async () => ({ selection }) }
  }
  t.after(() => {
    globalThis.fetch = originalFetch
    if (originalDocument)
      Object.defineProperty(globalThis, 'document', originalDocument)
    else delete globalThis.document
  })

  assert.deepEqual(await getAvatarSelection(), { selection })
  assert.deepEqual(await saveAvatarSelection(selection), { selection })
  assert.deepEqual(
    calls.map(({ url }) => url),
    [
      '/api/player/avatar-selection/',
      '/api/auth/csrf/',
      '/api/player/avatar-selection/',
    ],
  )
  assert.equal(calls[0].options.credentials, 'same-origin')
  assert.equal(calls[0].options.method ?? 'GET', 'GET')
  assert.equal(calls[2].options.method, 'POST')
  assert.equal(calls[2].options.credentials, 'same-origin')
  assert.equal(calls[2].options.headers['X-CSRFToken'], 'avatar-test-token')
  assert.equal(calls[2].options.headers['Content-Type'], 'application/json')
  assert.deepEqual(JSON.parse(calls[2].options.body), selection)
})
