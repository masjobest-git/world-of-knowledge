import test from 'node:test'
import assert from 'node:assert/strict'
import {
  isFamilyCode,
  readFamilyCode,
  readFamilyOverview,
  formatFamilyExpiry,
} from '../src/utils/familyAccounts.js'
import {
  getFamilyOverview,
  createFamilyCode,
  redeemFamilyCode,
  cancelFamilyRequest,
  revokeFamilyLink,
} from '../src/services/api.js'

const code = 'abcdefghijklmnopqrstuv-_'
const expiresAt = '2026-12-04T15:00:00.123456+00:00'
const empty = { enabled: true, openCode: null, links: [], pending: [] }

function mockApi(t, response, status = 200) {
  const calls = []
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document')
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { cookie: 'csrftoken=test-token' },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'document', original)
    else delete globalThis.document
  })
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options })
    return new Response(
      JSON.stringify(url === '/api/auth/csrf/' ? {} : response),
      { status: url === '/api/auth/csrf/' ? 200 : status },
    )
  })
  return calls
}

test('overview distinguishes approved links from pending requests and supports multiple children', () => {
  const links = [
    { id: 1, role: 'guardian', username: 'one' },
    { id: 2, role: 'guardian', username: 'two' },
    { id: 3, role: 'child', username: 'parent' },
  ]
  const pending = [{ id: 1, role: 'guardian', username: 'three', expiresAt }]
  assert.deepEqual(readFamilyOverview({ ...empty, links, pending }), {
    ...empty,
    links,
    pending,
  })
})

test('overview rejects malformed roles ids duplicates and expiry', () => {
  for (const change of [
    { enabled: 'true' },
    { openCode: {} },
    { links: [{ id: 0, role: 'guardian', username: 'x' }] },
    { links: [{ id: 1, role: 'admin', username: 'x' }] },
    {
      links: [
        { id: 1, role: 'child', username: 'x' },
        { id: 1, role: 'child', username: 'y' },
      ],
    },
    {
      pending: [{ id: 1, role: 'child', username: 'x', expiresAt: 'tomorrow' }],
    },
  ])
    assert.throws(() => readFamilyOverview({ ...empty, ...change }))
})

test('code is exact case-sensitive URL safe token and expiry is timezone aware', () => {
  assert.equal(isFamilyCode(code), true)
  for (const value of [
    null,
    code.slice(1),
    code + 'a',
    code.replace('-', '/'),
    ' ' + code,
  ])
    assert.equal(isFamilyCode(value), false)
  assert.deepEqual(readFamilyCode({ code, expiresAt, secret: 'ignored' }), {
    code,
    expiresAt,
  })
  assert.throws(() =>
    readFamilyCode({ code, expiresAt: '2026-12-04T15:00:00' }),
  )
  assert.match(formatFamilyExpiry(expiresAt), /16:00/)
})

test('overview never exposes token from server metadata and retains disabled state', () => {
  assert.deepEqual(
    readFamilyOverview({
      ...empty,
      enabled: false,
      openCode: { id: 1, expiresAt, code },
    }),
    { ...empty, enabled: false, openCode: { id: 1, expiresAt } },
  )
})

test('overview request is session scoped read only and no store', async (t) => {
  const calls = mockApi(t, empty)
  const signal = new AbortController().signal
  assert.deepEqual(await getFamilyOverview(signal), empty)
  assert.equal(calls[0].url, '/api/family/')
  assert.equal(calls[0].options.cache, 'no-store')
  assert.equal(calls[0].options.signal, signal)
  assert.equal(calls[0].options.credentials, 'same-origin')
})

test('generate uses own password and CSRF protected POST', async (t) => {
  const calls = mockApi(t, { code, expiresAt }, 201)
  assert.deepEqual(await createFamilyCode('test password'), { code, expiresAt })
  assert.deepEqual(
    calls.map((call) => call.url),
    ['/api/auth/csrf/', '/api/family/code/'],
  )
  assert.equal(calls[1].options.method, 'POST')
  assert.equal(calls[1].options.headers['X-CSRFToken'], 'test-token')
  assert.deepEqual(JSON.parse(calls[1].options.body), {
    password: 'test password',
  })
})

test('redeeming returns pending review not guardian access', async (t) => {
  const calls = mockApi(t, { status: 'pending_review' }, 201)
  assert.equal(
    await redeemFamilyCode(code, 'parent password'),
    'pending_review',
  )
  assert.equal(calls[1].url, '/api/family/redeem/')
  assert.deepEqual(JSON.parse(calls[1].options.body), {
    code,
    password: 'parent password',
  })
})

test('cancel and revoke use distinct scoped endpoints and password', async (t) => {
  const calls = mockApi(t, { removed: true })
  assert.equal(await cancelFamilyRequest(3, 'test'), true)
  assert.equal(await revokeFamilyLink(4, 'test'), true)
  assert.deepEqual(
    calls.map((call) => call.url),
    [
      '/api/auth/csrf/',
      '/api/family/requests/3/cancel/',
      '/api/auth/csrf/',
      '/api/family/links/4/revoke/',
    ],
  )
  assert.deepEqual(JSON.parse(calls[3].options.body), { password: 'test' })
})

test('invalid local credentials and ids do not send requests', async (t) => {
  const calls = mockApi(t, empty)
  await assert.rejects(createFamilyCode(''))
  await assert.rejects(redeemFamilyCode('short', 'test'))
  await assert.rejects(revokeFamilyLink('../other', 'test'))
  await assert.rejects(cancelFamilyRequest(0, 'test'))
  assert.equal(calls.length, 0)
})

test('forbidden access and unexpected success payload never become an approved relationship', async (t) => {
  mockApi(t, { error: 'Forbidden' }, 403)
  await assert.rejects(getFamilyOverview(), { status: 403 })
  await assert.rejects(redeemFamilyCode(code, 'test'), { status: 403 })
  await assert.rejects(revokeFamilyLink(1, 'test'), { status: 403 })
})
