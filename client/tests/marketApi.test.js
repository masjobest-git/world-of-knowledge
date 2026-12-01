import test from 'node:test'
import assert from 'node:assert/strict'
import { getMarketProgress, submitMarketAnswer } from '../src/services/api.js'

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status })
}

function csrfCookie(t) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document')
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { cookie: 'csrftoken=test-token' },
  })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'document', previous)
    else delete globalThis.document
  })
}

test('market progress loads authenticated server state', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () =>
    json({ completedIds: ['counting-1'] }),
  )
  assert.deepEqual(await getMarketProgress(), ['counting-1'])
  const [url, options] = fetchMock.mock.calls[0].arguments
  assert.equal(url, '/api/market/progress/')
  assert.equal(options.credentials, 'same-origin')
})

test('market sends only the actual numeric answer and CSRF token', async (t) => {
  csrfCookie(t)
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url) =>
    url.endsWith('/csrf/')
      ? json({ status: 'ok' })
      : json({
          correct: true,
          newlyCompleted: true,
          completedIds: ['counting-1'],
        }),
  )
  assert.equal((await submitMarketAnswer('counting-1', 1)).correct, true)
  const [url, options] = fetchMock.mock.calls[1].arguments
  assert.equal(url, '/api/market/quests/counting-1/complete/')
  assert.equal(options.method, 'POST')
  assert.equal(options.headers['X-CSRFToken'], 'test-token')
  assert.deepEqual(JSON.parse(options.body), { answer: 1 })
})

test('server controls correctness and replay does not claim a new completion', async (t) => {
  csrfCookie(t)
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url) =>
    url.endsWith('/csrf/')
      ? json({})
      : json({ correct: false, newlyCompleted: false, completedIds: [] }),
  )
  assert.equal((await submitMarketAnswer('counting-1', 2)).correct, false)
  fetchMock.mock.mockImplementation(async (url) =>
    url.endsWith('/csrf/')
      ? json({})
      : json({
          correct: true,
          newlyCompleted: false,
          completedIds: ['counting-1'],
        }),
  )
  assert.equal(
    (await submitMarketAnswer('counting-1', 1)).newlyCompleted,
    false,
  )
})

test('market rejects invalid answers and does not hide server errors', async (t) => {
  csrfCookie(t)
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url) =>
    url.endsWith('/csrf/')
      ? json({})
      : json({ error: 'Activity is locked.' }, 409),
  )
  for (const answer of [null, true, '1', -1, 1.5, 100001]) {
    await assert.rejects(submitMarketAnswer('counting-1', answer))
  }
  assert.equal(fetchMock.mock.callCount(), 0)
  await assert.rejects(submitMarketAnswer('counting-2', 2), { status: 409 })
})

test('invalid or unavailable progress is not treated as empty progress', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () =>
    json({ completedIds: ['counting-1', 'counting-1'] }),
  )
  await assert.rejects(getMarketProgress())
  fetchMock.mock.mockImplementation(async () =>
    json({ error: 'Authentication required.' }, 401),
  )
  await assert.rejects(getMarketProgress(), { status: 401 })
})
