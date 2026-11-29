import { useEffect, useRef, useState } from 'react'

import { CITY_NODES, INITIAL_PLAYER_NODE } from '../constants/cityPaths.js'

import { findPath } from '../utils/findPath.js'

const MOVEMENT_SPEED = 18

export default function useMovement() {
  const [playerNode, setPlayerNode] = useState(INITIAL_PLAYER_NODE)
  const [position, setPosition] = useState(CITY_NODES[INITIAL_PLAYER_NODE])
  const [companionPosition, setCompanionPosition] = useState(
    CITY_NODES[INITIAL_PLAYER_NODE],
  )
  const [isMoving, setIsMoving] = useState(false)
  const [direction, setDirection] = useState('right')

  const animationRef = useRef(null)
  const movingRef = useRef(false)
  const nodeRef = useRef(INITIAL_PLAYER_NODE)

  useEffect(() => {
    return () => {
      cancelAnimationFrame(animationRef.current)
      movingRef.current = false
    }
  }, [])

  function moveTo(destination, onArrival) {
    if (movingRef.current) {
      return false
    }

    const path = findPath(nodeRef.current, destination)

    if (!path.length) {
      return false
    }

    if (path.length === 1) {
      onArrival?.()
      return true
    }

    movingRef.current = true
    setIsMoving(true)

    let segmentIndex = 0
    let segmentStart = null

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    function finishMovement() {
      nodeRef.current = destination
      movingRef.current = false

      setPlayerNode(destination)
      setPosition(CITY_NODES[destination])
      setCompanionPosition(CITY_NODES[destination])
      setIsMoving(false)

      animationRef.current = null

      onArrival?.()
    }

    if (reducedMotion) {
      finishMovement()
      return true
    }

    function animate(timestamp) {
      const from = CITY_NODES[path[segmentIndex]]
      const to = CITY_NODES[path[segmentIndex + 1]]

      if (segmentStart === null) {
        segmentStart = timestamp

        if (to.x !== from.x) {
          setDirection(to.x > from.x ? 'right' : 'left')
        }
      }

      const distance = Math.hypot(to.x - from.x, to.y - from.y)

      const duration = Math.max(250, (distance / MOVEMENT_SPEED) * 1000)

      const progress = Math.min((timestamp - segmentStart) / duration, 1)

      const companionProgress = Math.max(0, progress - 0.18)

      setPosition({
        x: from.x + (to.x - from.x) * progress,
        y: from.y + (to.y - from.y) * progress,
      })

      setCompanionPosition({
        x: from.x + (to.x - from.x) * companionProgress,
        y: from.y + (to.y - from.y) * companionProgress,
      })

      if (progress === 1) {
        segmentIndex += 1
        segmentStart = null

        nodeRef.current = path[segmentIndex]
        setPlayerNode(path[segmentIndex])

        if (segmentIndex === path.length - 1) {
          finishMovement()
          return
        }
      }

      animationRef.current = requestAnimationFrame(animate)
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
