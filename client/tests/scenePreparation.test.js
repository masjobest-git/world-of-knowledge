import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createScenePreparation,
  loadSceneImage,
  prepareScene,
} from '../src/utils/scenePreparation.js'

function deferred() {
  let resolve
  let reject
  const promise = new Promise((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

test('a registered scene waits for both progress and decoded image', async () => {
  const progress = deferred()
  const panorama = deferred()
  const calls = []
  let ready = false
  const result = prepareScene({
    isGuest: false,
    getProgress: () => {
      calls.push('progress')
      return progress.promise
    },
    panorama: 'market.webp',
    loadImage: (src) => {
      calls.push(src)
      return panorama.promise
    },
  }).then((value) => {
    ready = true
    return value
  })
  await Promise.resolve()
  assert.deepEqual(calls, ['progress', 'market.webp'])
  progress.resolve(['counting-1'])
  await Promise.resolve()
  assert.equal(ready, false)
  panorama.resolve('decoded')
  assert.deepEqual(await result, { ids: ['counting-1'], image: 'decoded' })
})

test('guest prepares the image without requesting server progress', async () => {
  const result = await prepareScene({
    isGuest: true,
    getProgress: () => assert.fail('Guest requested server progress'),
    panorama: 'garden.webp',
    loadImage: async (src) => src,
  })
  assert.deepEqual(result, { ids: [], image: 'garden.webp' })
})

test('failed progress or image is not replaced with empty progress', async () => {
  for (const failProgress of [true, false]) {
    await assert.rejects(
      prepareScene({
        isGuest: false,
        getProgress: async () => {
          if (failProgress) throw new Error('progress')
          return ['counting-1']
        },
        panorama: 'market.webp',
        loadImage: async () => {
          if (!failProgress) throw new Error('image')
          return 'decoded'
        },
      }),
      /progress|image/,
    )
  }
})

test('walking and entering share one preparation; expired data is fetched again', async () => {
  let clock = 0
  let calls = 0
  const preparation = createScenePreparation({ now: () => clock })
  const load = async () => ++calls
  const first = preparation.prepare('market', load)
  assert.equal(preparation.prepare('market', load), first)
  assert.equal(await first, 1)
  assert.equal(await preparation.prepare('market', load), 1)
  clock = 30000
  assert.equal(await preparation.prepare('market', load), 2)
})

test('a failed or timed out preparation can be retried', async () => {
  const preparation = createScenePreparation({ timeout: 15 })
  await assert.rejects(
    preparation.prepare('market', async () => {
      throw new Error('network')
    }),
    /network/,
  )
  await assert.rejects(
    preparation.prepare('market', () => new Promise(() => {})),
    /timed out/,
  )
  assert.equal(
    await preparation.prepare('market', async () => 'ready'),
    'ready',
  )
})

test('clearing and changing destinations discard old preparation entries', async () => {
  const preparation = createScenePreparation()
  const old = deferred()
  const first = preparation.prepare('market', () => old.promise)
  preparation.clear()
  const second = preparation.prepare('market', async () => 'new')
  old.reject(new Error('old failure'))
  await assert.rejects(first, /old failure/)
  assert.equal(await second, 'new')
  assert.equal(
    preparation.prepare('market', () => assert.fail()),
    second,
  )
  assert.equal(
    await preparation.prepare('garden', async () => 'garden'),
    'garden',
  )
})

test('image loading waits for decoding and preserves the image reference', async () => {
  const decode = deferred()
  class TestImage {
    decode() {
      return decode.promise
    }
  }
  let ready = false
  const result = loadSceneImage('market.webp', TestImage).then((image) => {
    ready = true
    return image
  })
  await Promise.resolve()
  assert.equal(ready, false)
  decode.resolve()
  assert.equal((await result).src, 'market.webp')
  assert.equal(ready, true)
})
