export function loadSceneImage(src, ImageType = Image) {
  const image = new ImageType()
  if (typeof image.decode === 'function') {
    image.src = src
    return image.decode().then(() => image)
  }
  return new Promise((resolve, reject) => {
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Scene image unavailable.'))
    image.src = src
  })
}

export function createScenePreparation({
  maxAge = 30000,
  timeout = 8000,
  now = Date.now,
} = {}) {
  let current = null

  function prepare(area, load) {
    if (current?.area === area && now() - current.startedAt < maxAge) {
      return current.promise
    }

    let timer
    const entry = { area, startedAt: now() }
    entry.promise = Promise.race([
      Promise.resolve().then(load),
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Scene preparation timed out.')),
          timeout,
        )
      }),
    ])
      .catch((error) => {
        if (current === entry) current = null
        throw error
      })
      .finally(() => clearTimeout(timer))
    current = entry
    return entry.promise
  }

  return {
    prepare,
    clear() {
      current = null
    },
  }
}

export async function prepareScene({
  isGuest,
  getProgress,
  panorama,
  loadImage = loadSceneImage,
}) {
  const [ids, image] = await Promise.all([
    isGuest ? Promise.resolve([]) : Promise.resolve().then(getProgress),
    Promise.resolve().then(() => loadImage(panorama)),
  ])
  return { ids, image }
}
