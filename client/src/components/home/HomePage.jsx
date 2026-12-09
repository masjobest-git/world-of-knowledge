import GameLayout from '../layout/GameLayout'
import GameNavigation from '../layout/GameNavigation'
import GameButton from '../ui/GameButton'
import GamePanel from '../ui/GamePanel'
import GameIcon from '../ui/GameIcon'

import logo from '../../assets/branding/logo.webp'
import explorerGirl from '../../assets/characters/explorer-girl.webp'
import lynx from '../../assets/characters/lynx.webp'
import landscape from '../../assets/scenes/home-landscape.webp'

import './HomePage.css'

const adventureSteps = [
  { icon: 'book', title: 'Uči', description: 'Otkrij nova znanja.' },
  { icon: 'check', title: 'Rješavaj misije', description: 'Pomozi stanovnicima.' },
  { icon: 'star', title: 'Osvoji nagrade', description: 'Prikupi zvjezdice.' },
  { icon: 'hammer', title: 'Gradi i unapređuj', description: 'Stvori svoj svijet.' },
]

export default function HomePage({
  onPlay,
  onGuest,
  isAuthenticated,
  isGuest,
  loading,
}) {
  return (
    <GameLayout className="home-layout">
      <GameNavigation
        activePage="home"
        availablePages={['home']}
        onNavigate={() => {}}
      />

      <section className="home-hero">
        <div className="home-landscape">
          <img
            src={landscape}
            alt="Čarobna dolina Svijeta znanja"
            fetchPriority="high"
          />
        </div>

        <div className="home-introduction">
          <img
            className="home-logo"
            src={logo}
            alt="Svijet znanja"
            fetchPriority="high"
          />

          <div className="home-characters">
            <img
              className="home-explorer"
              src={explorerGirl}
              alt="Djevojčica istraživačica"
            />

            <img
              className="home-lynx"
              src={lynx}
              alt="Balkanski ris"
            />
          </div>
        </div>

        <div className="home-message">
          <GamePanel title="Tvoja avantura">
            <h1>Znanje gradi tvoj svijet!</h1>
            <p>
              Istražuj čarobnu dolinu, pomozi stanovnicima, rješavaj misije i
              izgradi svoj grad.
            </p>
          </GamePanel>
        </div>

        <div className="home-actions">
          <GameButton
            variant="success"
            size="large"
            className="home-play-button"
            onClick={onPlay}
            disabled={loading}
          >
            <span aria-hidden="true">▶</span>
            IGRAJ
          </GameButton>

          {loading ? (
            <div
              className="home-guest-button-placeholder"
              aria-hidden="true"
            >
              <GameButton variant="secondary" disabled>
                Istraži kao gost
              </GameButton>
            </div>
          ) : !isAuthenticated && !isGuest ? (
            <GameButton
              variant="secondary"
              onClick={onGuest}
            >
              Istraži kao gost
            </GameButton>
          ) : null}
        </div>
      </section>

      <section className="home-adventure">
        <GamePanel title="Izgradi svoj grad znanjem!">
          <div className="home-steps">
            {adventureSteps.map((step, index) => (
              <div className="home-step-group" key={step.icon}>
                <div className="home-step">
                  <GameIcon name={step.icon} size="xlarge" />
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>

                {index < adventureSteps.length - 1 && (
                  <span className="home-step__arrow" aria-hidden="true">
                    →
                  </span>
                )}
              </div>
            ))}
          </div>
        </GamePanel>
      </section>
    </GameLayout>
  )
}
