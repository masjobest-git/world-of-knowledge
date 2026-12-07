import { CITY_NODES, CITY_CONNECTIONS } from '../constants/cityPaths.js'

export function findPath(
  start,
  destination,
  nodes = CITY_NODES,
  connections = CITY_CONNECTIONS,
) {
  if (!Object.hasOwn(nodes, start) || !Object.hasOwn(nodes, destination)) {
    return []
  }

  const queue = [[start]]
  const visited = new Set([start])

  while (queue.length > 0) {
    const path = queue.shift()
    const current = path.at(-1)

    if (current === destination) {
      return path
    }

    for (const [first, second] of connections) {
      const next =
        first === current ? second : second === current ? first : null

      if (!next || !Object.hasOwn(nodes, next) || visited.has(next)) {
        continue
      }

      visited.add(next)
      queue.push([...path, next])
    }
  }

  return []
}
