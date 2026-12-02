import { useAvatarSelection } from '../avatars/AvatarContext'

import './PlayerCharacter.css'

export default function PlayerCharacter({ position, direction, isMoving }) {
  const { avatarImage: explorerGirl } = useAvatarSelection()

  return (
    <div
      className={`player-character ${isMoving ? 'is-moving' : ''}`}
      ref={(element) => {
        if (element) {
          element.style.setProperty('--character-x', `${position.x}%`)

          element.style.setProperty('--character-y', `${position.y}%`)
        }
      }}
    >
      <div className="player-character__shadow" />

      <img
        className={`player-character__image ${
          direction === 'left' ? 'is-facing-left' : ''
        }`}
        src={explorerGirl}
        alt="Tvoj istraživač"
        draggable="false"
      />

      <span className="player-character__marker" />
    </div>
  )
}
