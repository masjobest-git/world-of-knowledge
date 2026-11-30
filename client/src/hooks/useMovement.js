import { useEffect, useRef, useState } from 'react'

import {
  CITY_NODES,
  CITY_CONNECTIONS,
  INITIAL_PLAYER_NODE,
} from '../constants/cityPaths.js'

import { findPath } from '../utils/findPath.js'

const MOVEMENT_SPEED = 18

export default function useMovement(
  nodes = CITY_NODES,
  connections = CITY_CONNECTIONS,
  initialNode = INITIAL_PLAYER_NODE,
) {
  const [playerNode, setPlayerNode] = useState(initialNode)
  const [position, setPosition] = useState(nodes[initialNode])
  const [companionPosition, setCompanionPosition] = useState(nodes[initialNode])

  const [isMoving, setIsMoving] = useState(false)
  const [direction, setDirection] = useState('right')

  const animationRef = useRef(null)
  const movingRef = useRef(false)
  const nodeRef = useRef(initialNode)

  useEffect(() => {
    return () => {
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current)
      }

      movingRef.current = false
    }
  }, [])

  function moveTo(destination, onArrival) {
    if (movingRef.current) {
      return false
    }

    const path = findPath(nodeRef.current, destination, nodes, connections)

    if (path.length === 0) {
      return false
    }

    if (path.length === 1) {
      onArrival?.()
      return true
    }

    movingRef.current = true
    setIsMoving(true)

    const route = path.map((node) => nodes[node])

    const distances = [0]

    for (let index = 1; index < route.length; index++) {
      const previous = route[index - 1]
      const current = route[index]

      distances.push(
        distances[index - 1] +
          Math.hypot(current.x - previous.x, current.y - previous.y),
      )
    }

    const totalDistance = distances.at(-1)

    const duration = Math.max(250, (totalDistance / MOVEMENT_SPEED) * 1000)

    function finish() {
      const finalPosition = nodes[destination]

      nodeRef.current = destination

      setPlayerNode(destination)
      setPosition(finalPosition)
      setCompanionPosition(finalPosition)
      setIsMoving(false)

      movingRef.current = false
      animationRef.current = null

      onArrival?.()
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish()
      return true
    }

    function getPositionAt(distance) {
      const safeDistance = Math.max(0, Math.min(distance, totalDistance))

      for (let index = 1; index < route.length; index++) {
        if (safeDistance <= distances[index]) {
          const start = route[index - 1]
          const end = route[index]

          const length = distances[index] - distances[index - 1]

          const progress =
            length === 0 ? 1 : (safeDistance - distances[index - 1]) / length

          return {
            position: {
              x: start.x + (end.x - start.x) * progress,
              y: start.y + (end.y - start.y) * progress,
            },
            direction: end.x >= start.x ? 'right' : 'left',
          }
        }
      }

      return {
        position: route.at(-1),
        direction,
      }
    }

    let startTime = null

    function animate(timestamp) {
      if (startTime === null) {
        startTime = timestamp
      }

      const progress = Math.min((timestamp - startTime) / duration, 1)

      const distance = totalDistance * progress

      const player = getPositionAt(distance)

      const companion = getPositionAt(distance - 2.5 * (1 - progress))

      setPosition(player.position)
      setDirection(player.direction)
      setCompanionPosition(companion.position)

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate)
      } else {
        finish()
      }
    }

    animationRef.current = requestAnimationFrame(animate)

    return true
  }

  return {
    playerNode,
    position,
    companionPosition,
    isMoving,
    direction,
    moveTo,
  }
}
