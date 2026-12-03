import { useNarration } from '../../hooks/useGameAudio.js'
import GamePanel from '../ui/GamePanel'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'

export default function AreaCompletion({
  name,
  total,
  nextName,
  nextAvailable,
  replay,
  onContinue,
  returnLabel,
}) {
  useNarration(
    'Bravo, mali istraživaču! Uspješno si završio sve zadatke u ovoj radionici. Čestitamo!',
    name,
  )
  return (
    <GamePanel title="Čestitamo!">
      <div className="market-scene__completed">
        <GameIcon name="trophy" size="xlarge" />
        <h2>Savladao si oblast: {name}!</h2>
        <p>Uspješno si riješio svih {total} zadataka.</p>
        {nextName && (
          <p>
            {nextAvailable
              ? replay
                ? 'Sljedeća oblast: '
                : 'Otključana je nova oblast: '
              : 'Sljedeća oblast je u pripremi: '}
            <strong>{nextName}</strong>.
          </p>
        )}
        <GameButton variant="success" onClick={onContinue}>
          {nextName && nextAvailable ? `Nastavi na: ${nextName}` : returnLabel}
        </GameButton>
      </div>
    </GamePanel>
  )
}
