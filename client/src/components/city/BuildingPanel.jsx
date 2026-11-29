import GamePanel from '../ui/GamePanel'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'

import { getBuildingLevel } from '../../constants/buildings'

import './BuildingPanel.css'

export default function BuildingPanel({
  building,
  level,
  onClose,
  onStartMission,
}) {
  if (!building) {
    return null
  }

  const currentLevel = getBuildingLevel(building, level)
  const nextLevel = getBuildingLevel(building, level + 1)

  if (!currentLevel) {
    return null
  }

  return (
    <aside className="building-panel">
      <GamePanel title={building.name}>
        <button
          type="button"
          className="building-panel__close"
          onClick={onClose}
          aria-label="Zatvori detalje građevine"
        >
          ×
        </button>

        <div className="building-panel__subject">
          <GameIcon name={building.icon} />

          <span>{building.subject}</span>
        </div>

        <div className="building-panel__preview">
          <img src={currentLevel.image} alt={currentLevel.name} />

          <span className="building-panel__badge">Nivo {level}</span>
        </div>

        <h2>{currentLevel.name}</h2>

        <p className="building-panel__description">
          {currentLevel.description}
        </p>

        <div className="building-panel__progress">
          {building.levels.map((item) => (
            <div
              key={item.level}
              className={`building-panel__progress-level ${
                item.level <= level ? 'is-completed' : ''
              }`}
              aria-label={`Nivo ${item.level}${
                item.level <= level ? ', dostignut' : ''
              }`}
            >
              <GameIcon
                name={item.level <= level ? 'star' : 'lock'}
                size="small"
              />

              <span>{item.level}</span>
            </div>
          ))}
        </div>

        <div className="building-panel__mission">
          <h3>Uči i napreduj</h3>

          <p>{building.description}</p>

          <GameButton
            variant="success"
            onClick={() => onStartMission(building.locationName)}
          >
            <GameIcon name="book" size="small" />
            Započni misiju
          </GameButton>
        </div>

        {nextLevel ? (
          <div className="building-panel__upgrade">
            <h3>Sljedeća nadogradnja</h3>

            <img src={nextLevel.image} alt={nextLevel.name} loading="lazy" />

            <strong>{nextLevel.name}</strong>

            <p>{nextLevel.description}</p>

            <span className="building-panel__locked">
              <GameIcon name="lock" size="small" />
              Još nije dostupno
            </span>
          </div>
        ) : (
          <div className="building-panel__maximum">
            <GameIcon name="trophy" size="large" />

            <p>Dostignut je najveći nivo!</p>
          </div>
        )}
      </GamePanel>
    </aside>
  )
}
