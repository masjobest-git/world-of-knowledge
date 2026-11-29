import GamePanel from '../ui/GamePanel'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'

import lynx from '../../assets/characters/lynx.webp'

import './AdventurePanel.css'

export default function AdventurePanel({ onExplore, isGuest }) {
  return (
    <aside className="adventure-panel">
      <GamePanel title="Tvoja avantura">
        <div className="adventure-guide">
          <img src={lynx} alt="Ris, tvoj vodič kroz svijet" />

          <div className="adventure-guide__message">
            <h3>Hajde da istražujemo!</h3>

            <p>
              Svijet je pun novih znanja i stanovnika kojima je potrebna tvoja
              pomoć.
            </p>
          </div>
        </div>

        <div className="adventure-mission">
          <GameIcon name="book" size="large" />

          <div>
            <span className="adventure-mission__label">
              Tvoja sljedeća avantura
            </span>

            <h3>Istraži edukativne misije</h3>

            <p>Posjeti Pijacu, Biblioteku ili Baštu.</p>
          </div>
        </div>

        <GameButton variant="success" onClick={onExplore}>
          <GameIcon name="map" size="small" />
          Istraži misije
        </GameButton>

        <div className="adventure-building">
          <GameIcon name="hammer" size="large" />

          <div>
            <h3>Izgradi svoj grad</h3>

            <p>Učenjem ćeš otključavati nove mogućnosti za razvoj svijeta.</p>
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
