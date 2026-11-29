import GameIcon from '../ui/GameIcon'
import GameButton from '../ui/GameButton'

import explorerGirl from '../../assets/characters/explorer-girl.webp'

import './PlayerBar.css'

export default function PlayerBar({
  user,
  isGuest,
  onLogout,
  onRegister,
  loggingOut,
  stars,
  coins,
  level,
}) {
  return (
    <section className="player-bar">
      <div className="player-identity">
        <div className="player-avatar">
          <img src={explorerGirl} alt="Avatar istraživača" />
        </div>

        <div className="player-identity__details">
          <span className="player-identity__label">
            {isGuest ? 'Gost istraživač' : 'Moj istraživač'}
          </span>

          <strong>{isGuest ? 'Mali istraživač' : user?.username}</strong>

          <span className="player-level">Nivo {level}</span>
        </div>
      </div>

      <div className="player-resources">
        <div className="player-resource">
          <GameIcon name="star" size="large" />

          <div>
            <span>Zvjezdice</span>
            <strong>{stars}</strong>
          </div>
        </div>

        <div className="player-resource">
          <GameIcon name="coin" size="large" />

          <div>
            <span>Novčići</span>
            <strong>{coins}</strong>
          </div>
        </div>
      </div>

      <div className="player-account">
        {isGuest ? (
          <GameButton variant="gold" size="small" onClick={onRegister}>
            Kreiraj nalog
          </GameButton>
        ) : (
          <GameButton
            variant="secondary"
            size="small"
            onClick={onLogout}
            disabled={loggingOut}
          >
            {loggingOut ? 'Odjavljivanje...' : 'Odjavi se'}
          </GameButton>
        )}
      </div>
    </section>
  )
}
