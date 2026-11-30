import GameIcon from '../ui/GameIcon'
import PlayerCharacter from '../characters/PlayerCharacter'
import Companion from '../characters/Companion'

import { MARKET_STALLS, MARKET_QUESTS } from '../../constants/marketQuests.js'

import { MARKET_STALL_POSITIONS } from '../../constants/marketPaths.js'

import { getStallProgress, isStallUnlocked } from '../../utils/questProgress.js'

import panorama from '../../assets/scenes/market/market-world.webp'

import './MarketWorld.css'

export default function MarketWorld({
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
          src={panorama}
          alt="Čarobna Pijaca Svijeta znanja"
          draggable="false"
        />

        {MARKET_STALLS.map((stall, index) => {
          const progress = getStallProgress(
            MARKET_QUESTS,
            stall.id,
            completedIds,
          )

          const unlocked = isStallUnlocked(
            MARKET_QUESTS,
            stall.id,
            completedIds,
          )

          const available =
            unlocked && !progress.isCompleted && quest?.stall === stall.id

          const location = MARKET_STALL_POSITIONS[stall.id]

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
              disabled={!available || isMoving}
              onClick={() => onSelectStall(stall.id)}
              aria-label={`${index + 1}. ${stall.name}, ${progress.completed} od ${progress.total} zadataka`}
            >
              <span className="market-location__status">
                {progress.isCompleted ? (
                  <GameIcon name="check" size="small" />
                ) : available ? (
                  '!'
                ) : (
                  <GameIcon name="lock" size="small" />
                )}
              </span>

              <span className="market-location__label">
                <span className="market-location__symbol">{index + 1}.</span>

                <strong>{stall.name}</strong>
              </span>

              <span className="market-location__progress">
                {stall.npc} · {progress.completed}/{progress.total}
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
