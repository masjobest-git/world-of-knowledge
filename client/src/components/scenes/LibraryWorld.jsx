import GameIcon from '../ui/GameIcon'
import { LIBRARY_HOTSPOTS } from '../../constants/libraryPaths.js'
import { getStallProgress, isStallUnlocked } from '../../utils/questProgress.js'
import './LibraryWorld.css'

export default function LibraryWorld({ world, completedIds, onSelectStall }) {
  return (
    <div className="library-world__viewport">
      <div className="library-world">
        <img
          className="library-world__terrain"
          src={world.panorama}
          width="1672"
          height="941"
          alt={world.mapAlt}
          draggable="false"
        />
        {world.stalls.map((stall) => {
          const progress = getStallProgress(
            world.quests,
            stall.id,
            completedIds,
          )
          const unlocked = isStallUnlocked(world.quests, stall.id, completedIds)
          const { x, y, width, height } = LIBRARY_HOTSPOTS[stall.id]
          return (
            <button
              key={stall.id}
              type="button"
              className={`library-corner ${progress.isCompleted ? 'is-completed' : ''}`}
              style={{
                '--corner-x': `${x}%`,
                '--corner-y': `${y}%`,
                '--corner-width': `${width}%`,
                '--corner-height': `${height}%`,
              }}
              disabled={!unlocked}
              onClick={() => onSelectStall(stall.id)}
              aria-label={`${stall.name}, ${progress.completed} od ${progress.total} zadataka${unlocked ? '' : ', zaključano'}`}
            >
              <span className="library-corner__sign">
                <strong>{stall.name}</strong>
                <span>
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
      </div>
    </div>
  )
}
