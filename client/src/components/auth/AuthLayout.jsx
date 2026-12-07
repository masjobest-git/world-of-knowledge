import GameLayout from '../layout/GameLayout'
import GameButton from '../ui/GameButton'

import logo from '../../assets/branding/logo.webp'
import explorerGirl from '../../assets/characters/explorer-girl.webp'
import lynx from '../../assets/characters/lynx.webp'
import landscape from '../../assets/scenes/home-landscape.webp'

import './AuthLayout.css'

export default function AuthLayout({ children, onBack }) {
  return (
    <GameLayout className="auth-layout">
      <div className="auth-landscape">
        <img src={landscape} alt="" fetchPriority="high" />
      </div>

      <header className="auth-navigation">
        <GameButton variant="secondary" size="small" onClick={onBack}>
          <span aria-hidden="true">←</span>
          Nazad na početnu
        </GameButton>
      </header>

      <div className="auth-scene">
        <section className="auth-brand">
          <img className="auth-logo" src={logo} alt="Svijet znanja" />

          <div className="auth-characters">
            <img
              className="auth-explorer"
              src={explorerGirl}
              alt="Djevojčica istraživačica"
            />

            <img className="auth-lynx" src={lynx} alt="Balkanski ris" />
          </div>
        </section>

        <div className="auth-content">{children}</div>
      </div>

      <footer className="auth-footer">
        Svako novo znanje gradi tvoj svijet.
      </footer>
    </GameLayout>
  )
}
