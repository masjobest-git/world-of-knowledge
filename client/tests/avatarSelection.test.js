import test from 'node:test'
import assert from 'node:assert/strict'
import {
  isAvatarSelection,
  readGuestAvatar,
  writeGuestAvatar,
  readServerAvatar,
  GUEST_AVATAR_KEY,
} from '../src/utils/avatarSelection.js'

test('all four combinations are valid', () => {
  for (const avatar of ['girl', 'boy'])
    for (const companion of ['lynx', 'cat'])
      assert.equal(isAvatarSelection({ avatar, companion }), true)
})
test('invalid or extra fields are rejected', () => {
  for (const value of [
    null,
    [],
    {},
    { avatar: 'girl' },
    { avatar: 'boy', companion: 'dog' },
    { avatar: 'girl', companion: 'cat', coins: 100 },
  ])
    assert.equal(isAvatarSelection(value), false)
})
test('guest choices are stored separately from progress', () => {
  const data = new Map([['progress', 'unchanged']])
  const storage = {
    getItem: (key) => data.get(key),
    setItem: (key, value) => data.set(key, value),
  }
  assert.equal(readGuestAvatar(storage), null)
  const selection = { avatar: 'boy', companion: 'cat' }
  writeGuestAvatar(storage, selection)
  assert.deepEqual(readGuestAvatar(storage), selection)
  assert.equal(data.get('progress'), 'unchanged')
  data.set(GUEST_AVATAR_KEY, 'broken')
  assert.equal(readGuestAvatar(storage), null)
  assert.throws(() => writeGuestAvatar(storage, { avatar: 'invalid' }))
})
test('server response must be valid and missing selection is explicit', () => {
  assert.equal(readServerAvatar({ selection: null }), null)
  assert.deepEqual(
    readServerAvatar({ selection: { avatar: 'girl', companion: 'cat' } }),
    { avatar: 'girl', companion: 'cat' },
  )
  for (const response of [
    null,
    {},
    { selection: { avatar: 'bad', companion: 'cat' } },
  ])
    assert.throws(() => readServerAvatar(response))
})
