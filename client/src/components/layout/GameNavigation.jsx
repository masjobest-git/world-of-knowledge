import GameIcon from '../ui/GameIcon'
import './GameNavigation.css'

const navigationItems = [
  {
    id: 'home',
    label: 'Početna',
    icon: 'home',
  },
  {
    id: 'missions',
    label: 'Misije',
    icon: 'book',
  },
  {
    id: 'world',
    label: 'Mapa svijeta',
    icon: 'map',
  },
  {
    id: 'progress',
    label: 'Napredak',
    icon: 'progress',
  },
  {
    id: 'achievements',
    label: 'Dostignuća',
    icon: 'trophy',
  },
]

export default function GameNavigation({
  activePage = 'home',
  onNavigate,
  availablePages = ['home'],
  dailyChallenges = false,
}) {
  return (
    <nav className="game-navigation" aria-label="Glavna navigacija">
      {navigationItems.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`game-navigation__item ${
            activePage === item.id ? 'is-active' : ''
          }`}
          disabled={!availablePages.includes(item.id)}
          aria-current={activePage === item.id ? 'page' : undefined}
          onClick={() => onNavigate(item.id)}
        >
          <GameIcon name={item.icon} />

          <span>
            {dailyChallenges && item.id === 'missions'
              ? 'Dnevni izazovi'
              : dailyChallenges && item.id === 'progress'
                ? 'Moja porodica'
                : item.label}
          </span>
        </button>
      ))}
    </nav>
  )
}
