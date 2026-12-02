import GamePanel from '../ui/GamePanel'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'

import { useAvatarSelection } from '../avatars/AvatarContext'

import './AdventurePanel.css'

export default function AdventurePanel({ onExplore, isGuest, isMoving }) {
  const { companionImage: lynx, companionLabel } = useAvatarSelection()

  return (
    <aside className="adventure-panel">
      <GamePanel title="Tvoja avantura">
        <div className="adventure-guide">
          <img src={lynx} alt={companionLabel} />

          <div className="adventure-guide__message">
            <h3>Hajde da istražujemo!</h3>

            <p>
              Stanovnicima našeg svijeta potrebna je tvoja pomoć. Zajedno ćemo
              učiti i graditi grad!
            </p>
          </div>
        </div>

        <div className="adventure-mission">
          <GameIcon name="book" size="large" />

          <div>
            <span className="adventure-mission__label">
              Tvoja sljedeća avantura
            </span>

            <h3>Posjeti Pijacu</h3>

            <p>Pomozi trgovkinji da pripremi porudžbinu.</p>
          </div>
        </div>

        <GameButton variant="success" onClick={onExplore} disabled={isMoving}>
          <GameIcon name="map" size="small" />

          {isMoving ? 'Putujemo...' : 'Kreni na Pijacu'}
        </GameButton>

        <div className="adventure-building">
          <GameIcon name="hammer" size="large" />

          <div>
            <h3>Izgradi svoj grad</h3>

            <p>
              Rješavaj zadatke, osvajaj nagrade i otključavaj nove građevine.
            </p>
          </div>
        </div>

        {isGuest && (
          <p className="adventure-guest-note">
            Istražuješ kao gost. Kreiraj nalog za buduće čuvanje svog napretka.
          </p>
        )}
      </GamePanel>
    </aside>
  )
}
