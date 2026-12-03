import assert from 'node:assert/strict'
import test from 'node:test'
import {
  prepareImages,
  prepareCityEntry,
} from '../src/utils/entryPreparation.js'

function deferred() {
  let resolve
  let reject
  const promise = new Promise((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

function setup(isGuest = false) {
  const calls = []
  const images = new Map()
  const selection = deferred()
  const rewards = deferred()
  const options = {
    isGuest,
    getGuestSelection: () => {
      calls.push('guest-avatar')
      return selection.promise
    },
    getRegisteredSelection: () => {
      calls.push('server-avatar')
      return selection.promise
    },
    getGuestSummary: () => {
      calls.push('guest-rewards')
      return rewards.promise
    },
    getRegisteredSummary: () => {
      calls.push('server-rewards')
      return rewards.promise
    },
    sharedSources: ['terrain', 'boy', 'girl', 'cat', 'lynx'],
    getBuildingSources: (summary) => [
      `market-${summary.level}`,
      'library',
      'garden',
    ],
    loadImage: (source) => {
      const image = deferred()
      images.set(source, image)
      return image.promise
    },
  }
  return { options, calls, images, selection, rewards }
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

test('home readiness waits for every distinct decoded illustration', async () => {
  const images = new Map()
  let ready = false
  const result = prepareImages(
    ['landscape', 'logo', 'girl', 'lynx', 'lynx'],
    (source) => {
      const image = deferred()
      images.set(source, image)
      return image.promise
    },
  ).then((value) => {
    ready = true
    return value
  })
  assert.equal(images.size, 4)
  for (const source of ['landscape', 'logo', 'girl'])
    images.get(source).resolve(source)
  await tick()
  assert.equal(ready, false)
  images.get('lynx').resolve('lynx')
  assert.deepEqual(await result, ['landscape', 'logo', 'girl', 'lynx'])
})

test('registered world waits for saved selection, summary and exact building levels', async () => {
  const f = setup()
  let ready = false
  const pending = prepareCityEntry(f.options).then((value) => {
    ready = true
    return value
  })
  await tick()
  assert.deepEqual(f.calls, ['server-avatar', 'server-rewards'])
  for (const [source, image] of f.images) image.resolve(source)
  f.selection.resolve({ avatar: 'boy', companion: 'cat' })
  await tick()
  assert.equal(ready, false)
  f.rewards.resolve({ level: 3 })
  await tick()
  assert.equal(f.images.has('market-0'), false)
  assert.equal(f.images.has('market-3'), true)
  f.images.get('market-3').resolve('market-3')
  f.images.get('library').resolve('library')
  await tick()
  assert.equal(ready, false)
  f.images.get('garden').resolve('garden')
  const result = await pending
  assert.deepEqual(result.selection, { avatar: 'boy', companion: 'cat' })
  assert.equal(result.rewards.level, 3)
  assert.equal(result.images.length, 8)
})

test('guest preparation never reads registered player data and preserves missing selection', async () => {
  const f = setup(true)
  const pending = prepareCityEntry(f.options)
  await tick()
  assert.deepEqual(f.calls, ['guest-avatar', 'guest-rewards'])
  f.selection.resolve(null)
  f.rewards.resolve({ level: 0 })
  for (const [source, image] of f.images) image.resolve(source)
  await tick()
  for (const [source, image] of f.images) image.resolve(source)
  assert.equal((await pending).selection, null)
})

test('a failed image does not produce a partially ready world', async () => {
  const f = setup()
  const pending = prepareCityEntry(f.options)
  f.images.get('terrain').reject(new Error('decode failed'))
  await assert.rejects(pending, /decode failed/)
})

test('a failed account request is never replaced by default world data', async () => {
  const f = setup()
  const pending = prepareCityEntry(f.options)
  f.rewards.reject(new Error('request failed'))
  await assert.rejects(pending, /request failed/)
})
