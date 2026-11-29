import { CITY_NODES, CITY_CONNECTIONS } from '../constants/cityPaths.js'

export function findPath(start, destination) {
  if (
    !Object.hasOwn(CITY_NODES, start) ||
    !Object.hasOwn(CITY_NODES, destination)
  ) {
    return []
  }

  const queue = [[start]]
  const visited = new Set([start])

  while (queue.length > 0) {
    const path = queue.shift()
    const current = path[path.length - 1]

    if (current === destination) {
      return path
    }

    for (const [first, second] of CITY_CONNECTIONS) {
      const neighbor =
        first === current ? second : second === current ? first : null

      if (neighbor && !visited.has(neighbor)) {
        visited.add(neighbor)
        queue.push([...path, neighbor])
      }
    }
  }

  return []
}
