import GameIcon from '../ui/GameIcon'
import PlayerCharacter from '../characters/PlayerCharacter'
import Companion from '../characters/Companion'

import { getStallProgress, isStallUnlocked } from '../../utils/questProgress.js'

import './MarketWorld.css'

export default function MarketWorld({
  world,
  quest,
  completedIds,
  position,
  companionPosition,
  direction,
  isMoving,
  onSelectStall,
}) {
  return (
    <div className="market-world__viewport">
      <div className="market-world">
        <img
          className="market-world__terrain"
          src={world.panorama}
          width="1672"
          height="941"
          alt={world.mapAlt}
          draggable="false"
        />

        {world.stalls.map((stall, index) => {
          const progress = getStallProgress(
            world.quests,
            stall.id,
            completedIds,
          )

          const unlocked = isStallUnlocked(world.quests, stall.id, completedIds)

          const available =
            unlocked && !progress.isCompleted && quest?.stall === stall.id

          const location = world.positions[stall.id]

          return (
            <button
              key={stall.id}
              type="button"
              className={`market-location ${available ? 'is-available' : ''} ${
                progress.isCompleted ? 'is-completed' : ''
              }`}
              style={{
                '--stall-x': `${location.x}%`,
                '--stall-y': `${location.y}%`,
              }}
              disabled={!unlocked || isMoving}
              onClick={() => onSelectStall(stall.id)}
              aria-label={`${index + 1}. ${stall.name}, ${progress.completed} od ${progress.total} zadataka${unlocked ? '' : ', zaključano'}`}
              title={stall.npc}
            >
              <span className="market-location__label">
                <strong>
                  {index + 1}. {stall.name}
                </strong>
                <span className="market-location__progress">
                  {progress.completed}/{progress.total}{' '}
                  {progress.isCompleted ? (
                    <GameIcon name="check" size="small" />
                  ) : !unlocked ? (
                    <GameIcon name="lock" size="small" />
                  ) : (
                    '›'
                  )}
                </span>
              </span>
            </button>
          )
        })}

        <Companion
          position={companionPosition}
          direction={direction}
          isMoving={isMoving}
        />

        <PlayerCharacter
          position={position}
          direction={direction}
          isMoving={isMoving}
        />
      </div>
    </div>
  )
}
