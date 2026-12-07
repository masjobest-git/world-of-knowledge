import GamePanel from '../ui/GamePanel'
import GameIcon from '../ui/GameIcon'
import GameButton from '../ui/GameButton'
import { REWARD_POLICY } from '../../utils/rewards'

import './RewardsPanel.css'

const titles = {
  'first-step': 'Prvi korak',
  'young-explorer': 'Mali istraživač',
  'knowledge-builder': 'Graditelj znanja',
  'knowledge-master': 'Majstor znanja',
}

export default function RewardsPanel({ rewards, status, isGuest, onRetry }) {
  return (
    <GamePanel title="Moja dostignuća" className="rewards-panel">
      {status === 'loading' && <p role="status">Učitavamo tvoje nagrade...</p>}
      {status === 'error' && (
        <div className="rewards-panel__notice" role="alert">
          <p>Nagrade nijesu osvježene. Pokušaj ponovo.</p>
          <GameButton onClick={onRetry}>Pokušaj ponovo</GameButton>
        </div>
      )}
      {rewards && (
        <>
          <p className="rewards-panel__summary">
            Riješeni zadaci: {rewards.completedCount} · Nivo {rewards.level}
          </p>
          <div className="rewards-panel__grid">
            {REWARD_POLICY.milestones.map(({ id, required }) => {
              const earned = rewards.achievementIds.includes(id)
              return (
                <article
                  key={id}
                  className={`rewards-panel__achievement ${earned ? 'is-earned' : ''}`}
                >
                  <GameIcon name={earned ? 'trophy' : 'lock'} size="xlarge" />
                  <h3>{titles[id]}</h3>
                  <p>
                    {required === 1
                      ? 'Prvi riješeni zadatak'
                      : `${required} riješenih zadataka`}
                  </p>
                  <strong>
                    {earned
                      ? 'Osvojeno!'
                      : `${Math.min(rewards.completedCount, required)}/${required}`}
                  </strong>
                </article>
              )
            })}
          </div>
          <p className="rewards-panel__note">
            Za svaki prvi uspješno riješeni zadatak osvajaš zvjezdicu i 5
            novčića. Ponovljeni zadaci služe za vježbanje.
          </p>
        </>
      )}
      {isGuest && (
        <p className="rewards-panel__note">
          Nagrade gosta važe samo tokom trenutne igre.
        </p>
      )}
    </GamePanel>
  )
}
