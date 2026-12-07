import './GamePanel.css'

export default function GamePanel({
  title,
  children,
  className = '',
  variant = 'parchment',
}) {
  return (
    <section className={`game-panel game-panel--${variant} ${className}`}>
      {title && <h2 className="game-panel__title">{title}</h2>}

      <div className="game-panel__content">{children}</div>
    </section>
  )
}
