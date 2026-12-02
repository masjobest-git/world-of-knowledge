export const DEFAULT_AVATAR_SELECTION = Object.freeze({
  avatar: 'girl',
  companion: 'lynx',
})

export const GUEST_AVATAR_KEY = 'wok-avatar-selection-guest-v1'

export function isAvatarSelection(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).length === 2 &&
    ['girl', 'boy'].includes(value.avatar) &&
    ['lynx', 'cat'].includes(value.companion)
  )
}

export function readGuestAvatar(storage) {
  try {
    const value = JSON.parse(storage.getItem(GUEST_AVATAR_KEY))
    return isAvatarSelection(value) ? value : null
  } catch {
    return null
  }
}

export function writeGuestAvatar(storage, value) {
  if (!isAvatarSelection(value)) throw new Error('Neispravan izbor likova.')
  storage.setItem(GUEST_AVATAR_KEY, JSON.stringify(value))
  return value
}

export function readServerAvatar(value) {
  if (value?.selection === null) return null
  if (!isAvatarSelection(value?.selection)) {
    throw new Error('Neispravan odgovor servera.')
  }
  return value.selection
}
