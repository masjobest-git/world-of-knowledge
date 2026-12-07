import GamePanel from '../ui/GamePanel'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'

import { getBuildingLevel } from '../../constants/buildings'
import { getUpgradeRule, getUpgradeStatus } from '../../utils/buildingUpgrades'

import './BuildingPanel.css'

export default function BuildingPanel({
  building,
  level,
  onClose,
  onEnter,
  rewards,
  rewardStatus,
  onUpgrade,
  upgrading,
  entering = false,
  entryError = '',
  upgradeError,
  onRetry,
}) {
  if (!building) {
    return null
  }

  const currentLevel = getBuildingLevel(building, level)
  const nextLevel = getBuildingLevel(building, level + 1)
  const rule = getUpgradeRule(level + 1)
  const canUpgrade =
    rewards &&
    rule &&
    rewardStatus === 'ready' &&
    getUpgradeStatus(rewards, building.id, rule.level) === 'ready'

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
          disabled={upgrading}
          aria-label="Zatvori detalje građevine"
        >
          ×
        </button>

        <div className="building-panel__subject">
          <GameIcon name={building.icon} />
          <span>{building.subject}</span>
        </div>

        <div className="building-panel__preview">
          <img
            src={currentLevel.image}
            width={currentLevel.width}
            height={currentLevel.height}
            alt={currentLevel.name}
          />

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
            >
              <GameIcon
                name={item.level <= level ? 'star' : 'lock'}
                size="small"
              />

              <span>{item.level}</span>
            </div>
          ))}
        </div>

        <GameButton
          variant="success"
          disabled={!onEnter || upgrading || entering}
          onClick={() => onEnter?.(building.id)}
        >
          Uđi u{' '}
          {building.name === 'Pijaca'
            ? 'Pijacu'
            : building.name === 'Bašta'
              ? 'Baštu'
              : 'Biblioteku'}
        </GameButton>

        {entryError && <p role="alert">{entryError}</p>}
        {rewardStatus === 'loading' && (
          <p role="status">Učitavamo stanje grada...</p>
        )}
        {rewardStatus === 'error' && (
          <div role="alert">
            <p>Stanje grada nije učitano.</p>
            <GameButton onClick={onRetry}>Pokušaj ponovo</GameButton>
          </div>
        )}
        {upgradeError && <p role="alert">{upgradeError}</p>}
        {nextLevel && rule && (
          <div className="building-panel__upgrade">
            <h3>Sljedeća nadogradnja</h3>

            <img
              src={nextLevel.image}
              width={nextLevel.width}
              height={nextLevel.height}
              alt={nextLevel.name}
              loading="lazy"
            />

            <strong>{nextLevel.name}</strong>

            <p>
              Riješeni zadaci: {rewards?.areaCounts[building.id] ?? '—'}/
              {rule.required}
            </p>
            <p>Potrebno: {rule.cost} novčića</p>
            <p>Raspoloživo: {rewards?.coins ?? '—'} novčića</p>
            <GameButton
              variant="gold"
              disabled={!canUpgrade || upgrading || entering}
              onClick={() => onUpgrade(building.id, rule.level)}
            >
              {upgrading
                ? 'Nadograđujemo...'
                : `Nadogradi za ${rule.cost} novčića`}
            </GameButton>
          </div>
        )}
        {!nextLevel && (
          <div className="building-panel__maximum">
            <GameIcon name="trophy" size="large" />
            Najviši nivo je dostignut!
          </div>
        )}
      </GamePanel>
    </aside>
  )
}
