import logo from '../assets/branding/logo.webp'
import girl from '../assets/characters/explorer-girl.webp'
import lynx from '../assets/characters/lynx.webp'
import landscape from '../assets/scenes/home-landscape.webp'
import terrain from '../assets/world/terrain/city-terrain.webp'
import { AVATARS, COMPANIONS } from '../components/avatars/avatarAssets.js'
import { BUILDINGS, getBuildingLevel } from '../constants/buildings.js'
import { getAvatarSelection, getPlayerRewards } from '../services/api.js'
import { readGuestAvatar, readServerAvatar } from './avatarSelection.js'
import { getGuestRewards } from './rewards.js'
import { prepareCityEntry, prepareImages } from './entryPreparation.js'

export function prepareHomeEntry() {
  return prepareImages([landscape, logo, girl, lynx])
}

export function getLocalAvatar() {
  try {
    return readGuestAvatar(window.localStorage)
  } catch {
    return null
  }
}

export function prepareWorldEntry(isGuest) {
  return prepareCityEntry({
    isGuest,
    getGuestSelection: getLocalAvatar,
    getRegisteredSelection: async () =>
      readServerAvatar(await getAvatarSelection()),
    getGuestSummary: () => getGuestRewards(0),
    getRegisteredSummary: getPlayerRewards,
    sharedSources: [
      terrain,
      ...AVATARS.map((item) => item.image),
      ...COMPANIONS.map((item) => item.image),
    ],
    getBuildingSources: (rewards) =>
      BUILDINGS.map(
        (building) =>
          getBuildingLevel(building, rewards.buildingLevels[building.id]).image,
      ),
  })
}
