import { useAvatarSelection } from '../avatars/AvatarContext'

import './Companion.css'

export default function Companion({ position, direction, isMoving }) {
  const { companionImage: lynx, companionLabel } = useAvatarSelection()

  return (
    <div
      className={`companion ${isMoving ? 'is-moving' : ''}`}
      ref={(element) => {
        if (element) {
          element.style.setProperty('--companion-x', `${position.x}%`)

          element.style.setProperty('--companion-y', `${position.y}%`)
        }
      }}
    >
      <div className="companion__shadow" />

      <img
        className={`companion__image ${
          direction === 'left' ? 'is-facing-left' : ''
        }`}
        src={lynx}
        alt={companionLabel}
        draggable="false"
      />
    </div>
  )
}
