import { loadSceneImage } from './scenePreparation.js'

export async function prepareImages(sources, loadImage = loadSceneImage) {
  return Promise.all([...new Set(sources)].map((source) => loadImage(source)))
}

export async function prepareCityEntry({
  isGuest,
  getGuestSelection,
  getRegisteredSelection,
  getGuestSummary,
  getRegisteredSummary,
  sharedSources,
  getBuildingSources,
  loadImage = loadSceneImage,
}) {
  const preparedSelection = Promise.resolve().then(
    isGuest ? getGuestSelection : getRegisteredSelection,
  )
  const preparedRewards = Promise.resolve()
    .then(isGuest ? getGuestSummary : getRegisteredSummary)
    .then(async (rewards) => ({
      rewards,
      buildings: await prepareImages(getBuildingSources(rewards), loadImage),
    }))
  const [selection, { rewards, buildings }, images] = await Promise.all([
    preparedSelection,
    preparedRewards,
    prepareImages(sharedSources, loadImage),
  ])
  return { selection, rewards, images: [...images, ...buildings] }
}
