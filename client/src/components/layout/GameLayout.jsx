import './GameLayout.css'

export default function GameLayout({ children, className = '' }) {
  return (
    <main className={`game-layout ${className}`}>
      <div className="game-layout__content">{children}</div>
    </main>
  )
}
