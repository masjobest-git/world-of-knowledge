import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BUILDINGS } from '../../constants/buildings.js'
import { claimDailyBonus, getDailyChallenges } from '../../services/api.js'
import {
  claimGuestDaily,
  guestDailyStatus,
  readGuestDaily,
  withGuestDaily,
} from '../../utils/dailyChallenges.js'
import {
  cancelSpeech,
  playEffect,
  speakNarration,
} from '../../utils/gameAudio.js'
import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'
import './DailyChallenges.css'

const tasks = [
  {
    area: 'market',
    title: 'Mali matematičar',
    description: 'Tačno riješi jedan zadatak na Pijaci.',
  },
  {
    area: 'library',
    title: 'Istraživač riječi',
    description: 'Tačno riješi jedan zadatak u Biblioteci.',
  },
  {
    area: 'garden',
    title: 'Čuvar prirode',
    description: 'Tačno riješi jedan zadatak u Bašti.',
  },
]

export default function DailyChallenges({
  isGuest,
  onClose,
  onVisit,
  onReward,
}) {
  const dialog = useRef(null)
  const [daily, setDaily] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [claiming, setClaiming] = useState(false)
  const [revision, setRevision] = useState(0)
  const pending = useRef(false)
  const active = useRef(false)
  const sequence = useRef(0)

  useEffect(() => {
    const element = dialog.current
    active.current = true
    element.showModal()
    return () => {
      active.current = false
      element.close()
      cancelSpeech()
    }
  }, [])

  useEffect(() => {
    let live = true
    async function refresh() {
      if (pending.current) return
      const request = ++sequence.current
      try {
        const status = isGuest
          ? await withGuestDaily(() =>
              guestDailyStatus(readGuestDaily(window.localStorage)),
            )
          : await getDailyChallenges()
        if (live && request === sequence.current && !pending.current) {
          setDaily(status)
          setError('')
        }
      } catch {
        if (live && request === sequence.current && !pending.current)
          setError('Dnevni izazovi trenutno nijesu dostupni. Pokušaj ponovo.')
      }
    }
    refresh()
    const timer = window.setInterval(refresh, 30000)
    window.addEventListener('focus', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      live = false
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [isGuest, revision])

  async function claim(date) {
    if (pending.current || !daily?.pendingDates.includes(date)) return
    pending.current = true
    sequence.current += 1
    setClaiming(true)
    setError('')
    setMessage('')
    try {
      const result = isGuest
        ? await withGuestDaily(() => claimGuestDaily(window.localStorage, date))
        : await claimDailyBonus(date)
      if (!active.current) return
      setDaily(result.daily)
      onReward(result)
      if (result.awardedCoins) {
        setMessage('Bravo! Osvojio si 15 dodatnih novčića!')
        playEffect('reward')
        speakNarration('Bravo! Osvojio si petnaest dodatnih novčića!', true)
      } else {
        setMessage('Ova nagrada je već preuzeta.')
      }
    } catch {
      if (active.current) {
        if (!isGuest) onReward(null)
        setError('Nagrada nije potvrđena. Osvježi izazove i pokušaj ponovo.')
      }
    } finally {
      pending.current = false
      if (active.current) setClaiming(false)
    }
  }

  function close() {
    if (!pending.current) onClose()
  }

  return createPortal(
    <dialog
      ref={dialog}
      className="daily-challenges"
      aria-labelledby="daily-title"
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
    >
      <header className="daily-challenges__header">
        <div>
          <h2 id="daily-title">Dnevni izazovi</h2>
          <p>Svaki dan je nova prilika za učenje!</p>
        </div>
        <button
          type="button"
          className="daily-challenges__close"
          aria-label="Zatvori dnevne izazove"
          disabled={claiming}
          onClick={close}
        >
          ×
        </button>
      </header>
      {error && (
        <p role="alert" className="daily-challenges__error">
          {error}{' '}
          <button
            type="button"
            disabled={claiming}
            onClick={() => setRevision((value) => value + 1)}
          >
            Pokušaj ponovo
          </button>
        </p>
      )}
      {!daily && !error && <p role="status">Pripremamo dnevne izazove…</p>}
      {daily && (
        <>
          <p className="daily-challenges__date">
            {daily.date.split('-').reverse().join('.')}.
          </p>
          <div className="daily-challenges__tasks">
            {tasks.map((task) => {
              const done = daily.areas[task.area]
              const building = BUILDINGS.find((item) => item.id === task.area)
              return (
                <article className="daily-challenges__task" key={task.area}>
                  <img
                    src={building.levels[2].image}
                    alt=""
                    width="88"
                    height="88"
                  />
                  <div>
                    <h3>{task.title}</h3>
                    <p>{task.description}</p>
                    {done ? (
                      <span className="daily-challenges__done">
                        <GameIcon name="check" size="small" /> Završeno
                      </span>
                    ) : (
                      <GameButton
                        variant="success"
                        size="small"
                        disabled={claiming}
                        onClick={() => onVisit(task.area)}
                      >
                        Kreni u izazov
                      </GameButton>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
          <div className="daily-challenges__progress">
            <strong>Dnevni napredak</strong>
            <span>{daily.completedCount}/3</span>
          </div>
          <progress
            max={3}
            value={daily.completedCount}
            aria-label="Završeni dnevni izazovi"
          />
          <div className="daily-challenges__reward">
            <GameIcon name="trophy" size="large" />
            <div>
              <h3>15 novčića</h3>
              <p>
                {daily.claimed
                  ? 'Današnja nagrada je preuzeta.'
                  : 'Završi sva tri izazova i osvoji nagradu!'}
              </p>
            </div>
            <GameButton
              variant="gold"
              disabled={
                claiming ||
                Boolean(error) ||
                !daily.pendingDates.includes(daily.date)
              }
              onClick={() => claim(daily.date)}
            >
              {claiming
                ? 'Potvrđujemo…'
                : daily.claimed
                  ? 'Preuzeto'
                  : 'Preuzmi nagradu'}
            </GameButton>
          </div>
          {daily.pendingDates.filter((date) => date !== daily.date).length >
            0 && (
            <section className="daily-challenges__previous">
              <h3>Sačuvane nagrade</h3>
              {daily.pendingDates
                .filter((date) => date !== daily.date)
                .map((date) => (
                  <div key={date}>
                    <span>{date.split('-').reverse().join('.')}.</span>
                    <GameButton
                      variant="gold"
                      size="small"
                      disabled={claiming || Boolean(error)}
                      onClick={() => claim(date)}
                    >
                      Preuzmi 15
                    </GameButton>
                  </div>
                ))}
            </section>
          )}
          <p className="daily-challenges__streak">
            <GameIcon name="star" size="small" /> Uzastopni dani učenja:{' '}
            {daily.streak}
          </p>
          <p className="daily-challenges__note">
            Možeš učiti svojim tempom. Propušteni dan ne oduzima nagrade.
            Izazovi ne otključavaju radionice.
          </p>
          {isGuest && (
            <p className="daily-challenges__note">
              Dnevni napredak gosta čuva se u ovom browseru. Novčići gosta važe
              tokom trenutne avanture; za trajno čuvanje nagrada koristi nalog.
            </p>
          )}
        </>
      )}
      {message && (
        <p role="status" className="daily-challenges__done">
          {message}
        </p>
      )}
      <GameButton variant="secondary" disabled={claiming} onClick={close}>
        Nazad u svijet
      </GameButton>
    </dialog>,
    document.body,
  )
}
