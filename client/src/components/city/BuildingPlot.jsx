import GameIcon from '../ui/GameIcon'
import { getBuildingLevel } from '../../constants/buildings'

import './BuildingPlot.css'

export default function BuildingPlot({ building, level, selected, onSelect }) {
  const currentLevel = getBuildingLevel(building, level)

  if (!currentLevel) {
    return null
  }

  return (
    <button
      type="button"
      className={`building-plot building-plot--${building.id} ${
        selected ? 'is-selected' : ''
      }`}
      onClick={() => onSelect(building.id)}
      aria-label={`${building.name}, nivo ${level}`}
      aria-pressed={selected}
    >
      <img
        className="building-plot__image"
        src={currentLevel.image}
        width={currentLevel.width}
        height={currentLevel.height}
        alt=""
        draggable="false"
      />

      <span className="building-plot__information">
        <span className="building-plot__label">
          <GameIcon name={building.icon} size="small" />

          <span>{building.name}</span>
        </span>

        <span className="building-plot__level">Nivo {level}</span>
      </span>
    </button>
  )
}
