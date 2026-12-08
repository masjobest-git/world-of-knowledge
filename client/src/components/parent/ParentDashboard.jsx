import { useEffect, useState } from 'react'
import logo from '../../assets/branding/logo.webp'
import { BUILDINGS } from '../../constants/buildings.js'
import { getParentChildren, getParentProgress } from '../../services/api.js'
import {
  formatParentDate,
  learningSuggestion,
} from '../../utils/parentDashboard.js'
import GameButton from '../ui/GameButton'
import FamilyAccounts from './FamilyAccounts.jsx'
import './ParentDashboard.css'
import './ParentPortal.css'

function Metric({ label, value, detail }) {
  return (
    <div className="parent-report__metric">
      <span>{label}</span>
      <strong>{value}</strong>
      {detail && <small>{detail}</small>}
    </div>
  )
}

function WeeklyActivity({ week }) {
  const max = Math.max(1, ...week.map((day) => day.newCompletions))
  return (
    <section className="parent-report__section">
      <h3>Aktivnost posljednjih 7 dana</h3>
      <p className="parent-report__muted">Prvi put završeni zadaci po danima</p>
      <svg
        className="parent-report__chart"
        viewBox="0 0 350 130"
        role="img"
        aria-label={week
          .map((day) => `${formatParentDate(day.date)}: ${day.newCompletions}`)
          .join(', ')}
      >
        <path d="M4 106 H346" className="parent-report__axis" />
        {week.map((day, index) => {
          const height = (78 * day.newCompletions) / max
          const x = 25 + index * 50
          return (
            <g key={day.date}>
              <rect
                x={x - 15}
                y={106 - height}
                width="30"
                height={height}
                rx="5"
                className="parent-report__bar"
              />
              <text x={x} y={96 - height} textAnchor="middle">
                {day.newCompletions}
              </text>
              <text x={x} y="122" textAnchor="middle">
                {formatParentDate(day.date).slice(0, 6)}
              </text>
            </g>
          )
        })}
      </svg>
      <details className="parent-report__details">
        <summary>Detalji po danima</summary>
        <div className="parent-report__table-wrap">
          <table>
            <thead>
              <tr>
                <th>Datum</th>
                <th>Novi zadaci</th>
                <th>Tačni</th>
                <th>Pogrešni</th>
                <th>Izazovi</th>
              </tr>
            </thead>
            <tbody>
              {week.map((day) => (
                <tr key={day.date}>
                  <th scope="row">{formatParentDate(day.date)}</th>
                  <td>{day.newCompletions}</td>
                  <td>{day.correct}</td>
                  <td>{day.incorrect}</td>
                  <td>{day.dailyChallengeAreas}/3</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}

function topicAnswerLabel(topic) {
  return `${topic.answers.correct}/${topic.answers.total} tačnih · ${topic.answers.accuracy}%`
}

function TopicPerformance({ topics }) {
  const areas = [
    ['market', 'Pijaca'],
    ['library', 'Biblioteka'],
    ['garden', 'Bašta'],
  ]
  return (
    <section className="parent-report__section">
      <h3>Uspješnost po temama</h3>
      <p className="parent-report__muted">
        Rezultati obuhvataju odgovore koje je server provjerio, uključujući
        ponavljanje zadataka.
      </p>
      <div className="parent-report__topics">
        {areas.map(([area, label]) => (
          <div className="parent-report__topic-group" key={area}>
            <h4>{label}</h4>
            {topics[area].map((topic) => (
              <div className="parent-report__topic" key={topic.id}>
                <div>
                  <strong>{topic.label}</strong>
                  <span>
                    {topic.answers.total === 0
                      ? 'Nema podataka'
                      : topicAnswerLabel(topic)}
                  </span>
                </div>
                <progress
                  max="100"
                  value={topic.answers.accuracy ?? 0}
                  aria-label={`Uspješnost: ${topic.label}`}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}

function LearningSupport({ support }) {
  const areaLabels = {
    market: 'Pijaca',
    library: 'Biblioteka',
    garden: 'Bašta',
  }
  const topicLabels = {
    counting: 'Brojanje',
    addition: 'Sabiranje',
    subtraction: 'Oduzimanje',
    multiplication: 'Množenje',
    division: 'Dijeljenje',
    money: 'Novac',
    alphabet: 'Abeceda',
    numbers: 'Brojevi',
    'colors-shapes': 'Boje i oblici',
    animals: 'Životinje',
    'everyday-objects': 'Predmeti iz svakodnevnog života',
    'simple-sentences': 'Jednostavne rečenice',
    plants: 'Biljke',
    water: 'Voda',
    weather: 'Vrijeme',
    seasons: 'Godišnja doba',
    ecology: 'Zaštita prirode',
  }

  return (
    <section className="parent-report__section">
      <h3>Podrška pri učenju</h3>
      <p className="parent-report__muted">
        Ovdje se prikazuju ponovljene greške, kao signal da djetetu možda treba
        dodatna podrška. Greška nije ocjena niti procjena sposobnosti.
      </p>
      {support.items.length === 0 ? (
        <p>Nema zadataka koji trenutno zahtijevaju dodatno ponavljanje.</p>
      ) : (
        <div className="parent-report__support-list">
          {support.items.map((item) => (
            <article
              className="parent-report__support-item"
              key={`${item.area}-${item.questId}`}
            >
              <div className="parent-report__area-title">
                <strong>
                  {areaLabels[item.area]} ·{' '}
                  {topicLabels[item.topic] || item.topic}
                </strong>
                <span>{item.incorrectCount} pogrešnih pokušaja</span>
              </div>
              <p>{item.prompt}</p>
              <p>
                <strong>Tačan odgovor:</strong> {item.correctAnswer}
              </p>
              <p className="parent-report__muted">
                Posljednji pogrešan odgovor:{' '}
                {new Date(item.lastIncorrectAt).toLocaleString('sr-Latn-ME')}
              </p>
              <details className="parent-report__details">
                <summary>Prikaži odgovore djeteta</summary>
                <ul>
                  {item.recentAttempts.map((attempt, index) => (
                    <li key={`${attempt.createdAt}-${index}`}>
                      {attempt.answer} —{' '}
                      {attempt.isCorrect ? 'Tačno' : 'Netačno'} ·{' '}
                      {new Date(attempt.createdAt).toLocaleString('sr-Latn-ME')}
                    </li>
                  ))}
                </ul>
              </details>
              {item.recovered && (
                <p className="parent-report__recovered">
                  <strong>Napredak:</strong> Dijete je kasnije uspješno riješilo
                  ovaj zadatak.
                  {item.recoveredAt &&
                    ` ${new Date(item.recoveredAt).toLocaleString('sr-Latn-ME')}`}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

function LearningReport({ report }) {
  const accuracy =
    report.answers.accuracy === null
      ? '—'
      : `${report.answers.accuracy.toLocaleString('sr-Latn-ME')}%`
  return (
    <div className="parent-report__body">
      <div className="parent-report__intro">
        <h3>Napredak: {report.child.username}</h3>
        <p>Stanje na dan {formatParentDate(report.date)}</p>
      </div>
      <div className="parent-report__metrics">
        <Metric
          label="Završeni zadaci"
          value={`${report.completed} / ${report.total}`}
        />
        <Metric
          label="Završene radionice"
          value={`${report.workshopsCompleted} / ${report.workshopsTotal}`}
        />
        <Metric
          label="Evidentirana uspješnost"
          value={accuracy}
          detail={`${report.answers.total} provjerenih odgovora`}
        />
        <Metric label="Dani učenja" value={report.learningDays} />
      </div>
      <section className="parent-report__section">
        <h3>Napredak po oblastima</h3>
        {BUILDINGS.map((building) => {
          const area = report.areas[building.id]
          return (
            <div className="parent-report__area" key={building.id}>
              <img
                src={building.levels[1].image}
                alt=""
                width="64"
                height="56"
              />
              <div>
                <div className="parent-report__area-title">
                  <strong>{building.subject}</strong>
                  <span>
                    {area.completed}/{area.total}
                  </span>
                </div>
                <progress
                  max={area.total}
                  value={area.completed}
                  aria-label={`Završeni zadaci: ${building.subject}`}
                />
                <small>
                  {area.workshopsCompleted}/{area.workshopsTotal} radionica ·{' '}
                  {area.answers.correct} tačnih / {area.answers.incorrect}{' '}
                  pogrešnih
                </small>
              </div>
            </div>
          )
        })}
      </section>
      <TopicPerformance topics={report.topics} />
      <LearningSupport support={report.learningSupport} />
      <WeeklyActivity week={report.week} />
      <section className="parent-report__section">
        <h3>Odgovori i obuhvat statistike</h3>
        <div className="parent-report__metrics">
          <Metric label="Tačni odgovori" value={report.answers.correct} />
          <Metric label="Pogrešni odgovori" value={report.answers.incorrect} />
        </div>
        <p className="parent-report__muted">
          {report.answers.firstRecordedDay
            ? `Evidencija od ${formatParentDate(report.answers.firstRecordedDay)} `
            : 'Još nema evidentiranih odgovora. '}
          Prikazani su odgovori koje je server provjerio od uključivanja
          evidencije, uključujući ponavljanja. Pokušaji obrađeni samo u
          radionici nijesu obuhvaćeni.
        </p>
      </section>
      <section className="parent-report__section">
        <h3>Dnevni izazovi i nagrade</h3>
        <div className="parent-report__metrics">
          <Metric
            label="Dani sa sva 3 izazova"
            value={report.dailyChallenges.completedDays}
          />
          <Metric
            label="Uzastopni dani izazova"
            value={report.dailyChallenges.streak}
          />
          <Metric label="Zarađeni novčići" value={report.rewards.coinsEarned} />
          <Metric label="Potrošeni novčići" value={report.rewards.coinsSpent} />
          <Metric label="Trenutno stanje" value={report.rewards.coins} />
          <Metric
            label="Dnevni bonusi"
            value={report.rewards.dailyBonusCoins}
            detail="Uključeni u zarađene novčiće"
          />
        </div>
      </section>
      <section className="parent-report__suggestion">
        <h3>Ideja za dalje učenje</h3>
        <p>{learningSuggestion(report)}</p>
        <small>
          Predlog se zasniva na najmanje tri provjerena odgovora po temi, a ne
          na procjeni sposobnosti djeteta.
        </small>
      </section>
    </div>
  )
}

function accessMessage(error) {
  if (error.status === 401) return 'Sesija je istekla. Prijavite se ponovo.'
  if (error.status === 403) return 'Roditeljski pregled trenutno nije omogućen.'
  if (error.status === 404) return 'Ovaj nalog više nije dostupan za pregled.'
  return 'Pregled trenutno nije dostupan. Pokušajte ponovo.'
}

function ChildReport({ childId }) {
  const [result, setResult] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    const loadReport = () => {
      getParentProgress(childId, controller.signal).then(
        (report) => {
          if (!controller.signal.aborted) setResult({ report })
        },
        (error) => {
          if (!controller.signal.aborted)
            setResult({ error: accessMessage(error) })
        },
      )
    }
    loadReport()
    const interval = window.setInterval(loadReport, 15000)
    return () => {
      window.clearInterval(interval)
      controller.abort()
    }
  }, [childId])
  if (!result) return <p role="status">Učitavamo pregled napretka...</p>
  if (result.error)
    return (
      <p className="parent-report__error" role="alert">
        {result.error}
      </p>
    )
  return <LearningReport report={result.report} />
}

function ParentContent() {
  const [result, setResult] = useState(null)
  const [selected, setSelected] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    getParentChildren(controller.signal).then(
      (children) => {
        if (!controller.signal.aborted) setResult({ children })
      },
      (error) => {
        if (!controller.signal.aborted)
          setResult({ error: accessMessage(error) })
      },
    )
    return () => controller.abort()
  }, [])
  if (!result) return <p role="status">Provjeravamo roditeljski pristup...</p>
  if (result.error)
    return (
      <p className="parent-report__error" role="alert">
        {result.error}
      </p>
    )
  if (!result.children.length)
    return (
      <div className="parent-report__section">
        <h3>Nema povezanih naloga</h3>
        <p>
          Otvorite karticu Moja porodica i unesite kod dječjeg naloga. Za
          pristup je potrebna provjera ovlašćenja od strane administratora.
        </p>
      </div>
    )
  const childId = result.children.some((child) => child.id === selected)
    ? selected
    : result.children[0].id
  return (
    <>
      <label className="parent-report__selector">
        Dječji nalog
        <select
          value={childId}
          onChange={(event) => setSelected(Number(event.target.value))}
        >
          {result.children.map((child) => (
            <option key={child.id} value={child.id}>
              {child.username}
            </option>
          ))}
        </select>
      </label>
      <ChildReport key={childId} childId={childId} />
    </>
  )
}

export default function ParentDashboard({
  username,
  onLogout,
  loggingOut,
  error,
}) {
  const [revision, setRevision] = useState(0)
  const [section, setSection] = useState('progress')
  useEffect(() => {
    const refresh = () => setRevision((value) => value + 1)
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [])
  return (
    <main className="parent-portal">
      <header className="parent-portal__brand">
        <img src={logo} alt="Svijet znanja" />
        <div>
          <p>Roditeljski portal</p>
          <h1>Moja porodica</h1>
          <span>Prijavljeni nalog: {username}</span>
        </div>
        <GameButton
          variant="secondary"
          size="small"
          onClick={onLogout}
          disabled={loggingOut}
        >
          {loggingOut ? 'Odjavljivanje...' : 'Odjavi se'}
        </GameButton>
      </header>
      <section
        className="parent-report parent-report--standalone"
        aria-labelledby="parent-report-title"
      >
        <header className="parent-report__header">
          <div>
            <p className="parent-report__eyebrow">
              Svijet znanja · Za roditelje
            </p>
            <h2 id="parent-report-title">
              {section === 'progress'
                ? 'Pregled napretka'
                : 'Upravljanje porodičnim nalozima'}
            </h2>
            <p>Mali koraci prema velikom znanju.</p>
          </div>
        </header>
        {error && (
          <p role="alert" className="parent-report__error">
            {error}
          </p>
        )}
        <nav className="parent-report__tabs" aria-label="Roditeljski panel">
          <button
            type="button"
            aria-pressed={section === 'progress'}
            onClick={() => setSection('progress')}
          >
            Napredak
          </button>
          <button
            type="button"
            aria-pressed={section === 'family'}
            onClick={() => setSection('family')}
          >
            Moja porodica
          </button>
        </nav>
        {section === 'progress' ? (
          <>
            <div className="parent-report__toolbar">
              <span>Samo za pregled</span>
              <GameButton
                variant="secondary"
                size="small"
                onClick={() => setRevision((value) => value + 1)}
              >
                Osvježi
              </GameButton>
            </div>
            <ParentContent key={revision} />
          </>
        ) : (
          <FamilyAccounts
            role="guardian"
            onProgress={() => {
              setRevision((value) => value + 1)
              setSection('progress')
            }}
          />
        )}
        <footer className="parent-report__footer">
          Podaci se prikazuju samo za odobrene povezane naloge.
        </footer>
      </section>
    </main>
  )
}
