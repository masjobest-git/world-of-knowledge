import { useEffect, useState } from 'react'
import { GARDEN_QUESTS } from '../../constants/gardenQuests.js'
import {
  getGardenEcologyLesson,
  readEcologyDrop,
} from '../../utils/gardenEcologyWorkshop.js'
import {
  startEcologyRescue,
  ecologyRescueTransition,
  ecologyNatureHealth,
} from '../../utils/gardenEcologyRescue.js'
import './GardenEcologyWorkshop.css'

const quests = GARDEN_QUESTS.filter((quest) => quest.topic === 'ecology')
const icons = import.meta.glob(
  '../../assets/scenes/garden/ecology/*.{svg,webp}',
  {
    eager: true,
    import: 'default',
    query: '?url',
  },
)
const mime = 'application/x-wok-ecology-answer'

function picture(name) {
  return (
    icons[`../../assets/scenes/garden/ecology/${name}.webp`] ??
    icons[`../../assets/scenes/garden/ecology/${name}.svg`]
  )
}

function speak(text) {
  const speech = window.speechSynthesis
  const voices = speech?.getVoices() ?? []
  const local = voices.filter((voice) =>
    /^(sr|hr|bs|cnr)([-_]|$)/i.test(voice.lang),
  )
  const voice = local[0]
  if (!speech || !voice || !window.SpeechSynthesisUtterance) return false
  speech.cancel()
  const utterance = new window.SpeechSynthesisUtterance(text)
  utterance.voice = voice
  utterance.lang = voice.lang
  utterance.rate = 0.85
  speech.speak(utterance)
  return true
}

export default function GardenEcologyWorkshop(props) {
  const [autoSpeak, setAutoSpeak] = useState(true)
  return (
    <EcologyAdventure
      key={props.quest.id}
      {...props}
      autoSpeak={autoSpeak}
      setAutoSpeak={setAutoSpeak}
    />
  )
}

function EcologyAdventure({
  quest,
  completedIds,
  selected,
  solved,
  pending,
  help,
  feedback,
  onSelect,
  onApply,
  onNext,
  onHelp,
  onReset,
  onBack,
  autoSpeak,
  setAutoSpeak,
}) {
  const lesson = getGardenEcologyLesson(quest)
  const [audioStatus, setAudioStatus] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const [experimentRun, setExperimentRun] = useState(0)
  const [rescue, setRescue] = useState(null)
  const [rescueHelp, setRescueHelp] = useState(false)
  const mission = rescue?.mission
  const phase = rescue?.phase
  const health = ecologyNatureHealth(rescue)
  const repairing = phase === 'repair'
  const restored = phase === 'restored'
  const rescueQuestion = phase === 'question'
  const damaged = Boolean(rescue && !restored)
  const text = rescueQuestion
    ? mission.question
    : repairing
      ? 'Klikni na označene predmete na livadi i završi sve korake.'
      : restored
        ? mission.restored
        : solved
          ? quest.fact
          : quest.prompt
  const spokenText = rescueQuestion
    ? `${mission.consequence} ${text}`
    : solved && quest.position === 10
      ? `${text} Bravo, mali čuvaru planete! Priroda je naš zajednički dom. Čuvaj je svakoga dana!`
      : text
  const title = rescueQuestion
    ? 'Prirodi je potrebna pomoć!'
    : repairing
      ? 'Misija spašavanja'
      : restored
        ? 'Priroda ponovo oživljava!'
        : solved
          ? 'Bravo!'
          : lesson.title
  const currentOptions = rescueQuestion
    ? mission.options.map(([label, icon]) => ({ label, icon }))
    : quest.options.map((label, index) => ({
        label,
        icon: lesson.icons[index],
      }))
  const currentSelection = rescueQuestion ? rescue.selected : selected
  const currentWrong = rescueQuestion ? rescue.wrong : Boolean(feedback)
  const status = rescueQuestion
    ? rescue.wrong
      ? 'Pokušaj drugi način. Prirodi i dalje treba pomoć.'
      : mission.consequence
    : repairing
      ? `Koraci spašavanja: ${rescue.done.length}/${mission.actions.length}.`
      : restored
        ? 'Bravo! Ubrzani prikaz oporavka je završen.'
        : solved
          ? quest.position === 10
            ? 'Čestitamo, mali čuvaru planete!'
            : 'Odlično! Pogledaj kako tvoj izbor pomaže prirodi.'
          : feedback || 'Izaberi odgovoran postupak ili prevuci karticu.'

  function send(action) {
    setRescue((state) => ecologyRescueTransition(state, action))
  }

  function applyAnswer(answer) {
    if (
      pending ||
      solved ||
      rescue ||
      !Number.isInteger(answer) ||
      answer < 0 ||
      answer > 2
    )
      return
    const nextRescue = startEcologyRescue(quest, answer)
    if (nextRescue) {
      setRescueHelp(false)
      setRescue(nextRescue)
      onReset()
      return
    }
    onApply(answer)
  }

  function verify() {
    if (restored) {
      send({ type: 'return' })
      setRescueHelp(false)
      onReset()
      return
    }
    if (rescueQuestion) {
      send({ type: 'verify' })
      return
    }
    if (solved) onNext()
    else applyAnswer(selected)
  }
  const count = quests.filter((item) => completedIds.includes(item.id)).length
  const chosen = selected !== null && !feedback ? lesson.icons[selected] : null

  useEffect(() => {
    const speech = window.speechSynthesis
    if (!speech) return
    if (!autoSpeak) return () => speech.cancel()
    let spoken = false
    function speakWhenReady() {
      if (!spoken) spoken = speak(spokenText)
    }
    speakWhenReady()
    if (!spoken) speech.addEventListener('voiceschanged', speakWhenReady)
    return () => {
      speech.removeEventListener('voiceschanged', speakWhenReady)
      speech.cancel()
    }
  }, [quest.id, spokenText, autoSpeak])

  function listen() {
    setAudioStatus(
      speak(spokenText)
        ? null
        : { id: quest.id, text: 'Glas nije dostupan na ovom uređaju.' },
    )
  }

  function drop(event) {
    event.preventDefault()
    setDragOver(false)
    const answer = readEcologyDrop(event.dataTransfer.getData(mime))
    if (answer !== null) applyAnswer(answer)
  }

  return (
    <section
      className="garden-ecology-workshop"
      aria-label="Zaštita prirode – Mali čuvar planete"
    >
      <div className="garden-ecology-workshop__stage">
        <header className="garden-ecology-workshop__header">
          <button type="button" onClick={onBack} disabled={pending}>
            ← Bašta
          </button>
          <h2>Zaštita prirode – Mali čuvar planete</h2>
          <span>★ {count}/10</span>
        </header>
        <div className="garden-ecology-workshop__instruction">
          <small>Misija {quest.position}/10</small>
          <h3>{title}</h3>
          <p>{text}</p>
          <div className="garden-ecology-workshop__audio">
            <button type="button" onClick={listen}>
              ▶ {solved || rescue ? 'Poslušaj objašnjenje' : 'Poslušaj'}
            </button>
            <button
              type="button"
              aria-pressed={autoSpeak}
              onClick={() => {
                window.speechSynthesis?.cancel()
                setAutoSpeak((value) => !value)
              }}
            >
              {autoSpeak ? 'Auto ♪' : 'Auto ×'}
            </button>
          </div>
          {audioStatus?.id === quest.id && (
            <small role="status">{audioStatus.text}</small>
          )}
        </div>
        <div className="garden-ecology-workshop__scene">
          <div
            className={`eco-nature-health ${damaged ? 'is-damaged' : ''}`}
            role="status"
            aria-label={`Zdravlje prirode u igri: ${health}%`}
          >
            <span>🌿 Zdravlje prirode</span>
            <div className="eco-health-leaves" aria-hidden="true">
              {Array.from({ length: 5 }, (_, index) => (
                <span
                  key={index}
                  className={health >= (index + 1) * 20 ? 'is-full' : ''}
                >
                  ♥
                </span>
              ))}
            </div>
            <small>{health}%</small>
          </div>
          {rescue && (
            <div
              className={`eco-damage eco-damage--${mission.effect} eco-damage-step-${rescue.done.length} ${restored ? 'is-restored' : ''}`}
              aria-hidden="true"
            >
              <div className="eco-damage-tint" />
              {mission.effect === 'smog' && (
                <>
                  <span className="eco-smog eco-smog-one" />
                  <span className="eco-smog eco-smog-two" />
                </>
              )}
              {rescueQuestion &&
                ['litter', 'water', 'battery', 'wilt'].includes(
                  mission.effect,
                ) && (
                  <div className="eco-damage-props">
                    <img
                      src={picture(
                        mission.effect === 'wilt'
                          ? 'uproot'
                          : mission.effect === 'battery'
                            ? 'battery'
                            : 'meadow-trash',
                      )}
                      alt=""
                    />
                    <img
                      src={picture(
                        mission.effect === 'wilt'
                          ? 'dry-tree'
                          : mission.effect === 'water'
                            ? 'river-trash'
                            : 'bottle',
                      )}
                      alt=""
                    />
                    {mission.effect === 'litter' && (
                      <img src={picture('banana')} alt="" />
                    )}
                  </div>
                )}
            </div>
          )}
          {repairing ? (
            <div
              className="eco-rescue-objects"
              aria-label="Koraci spašavanja prirode"
            >
              {mission.actions.map(([label, icon], index) => (
                <button
                  key={index}
                  type="button"
                  className={`eco-rescue-object ${rescue.done.includes(index) ? 'is-collected' : ''}`}
                  disabled={
                    rescue.done.includes(index) ||
                    (index === mission.actions.length - 1 &&
                      rescue.done.length < index)
                  }
                  onClick={() => send({ type: 'repair', index })}
                  aria-label={label}
                >
                  <img src={picture(icon)} alt="" draggable="false" />
                  <span>{rescue.done.includes(index) ? '✓' : label}</span>
                </button>
              ))}
            </div>
          ) : restored ? (
            <div
              className="eco-restoration"
              role="img"
              aria-label="Obnovljena priroda"
            >
              <img src={picture('clean-meadow')} alt="" />
              <img src={picture('flower')} alt="" />
              <img src={picture('clean-river')} alt="" />
              <strong>Priroda je spašena!</strong>
            </div>
          ) : rescueQuestion ? (
            <div className="eco-impact-sign">
              <img
                src={picture(
                  mission.effect === 'smog'
                    ? 'smoke'
                    : mission.effect === 'wilt'
                      ? 'dry-tree'
                      : mission.effect === 'energy'
                        ? 'light-on'
                        : mission.effect === 'water'
                          ? 'dirty-water'
                          : mission.effect === 'battery'
                            ? 'battery'
                            : 'meadow-trash',
                )}
                alt=""
              />
              <span>Hajde da popravimo štetu!</span>
            </div>
          ) : solved ? (
            quest.position === 10 ? (
              <div
                key={`${quest.id}-${experimentRun}`}
                className="garden-ecology-workshop__finale"
                aria-label="Čista priroda, zdrava šuma i zaštićena planeta"
              >
                <img src={picture('clean-river')} alt="Čista rijeka" />
                <img src={picture('globe')} alt="Planeta Zemlja" />
                <img src={picture('forest')} alt="Zdrava šuma" />
                <strong className="eco-finale-medal">✦ Čuvar planete ✦</strong>
              </div>
            ) : (
              <div
                key={`${quest.id}-${experimentRun}`}
                className="garden-ecology-workshop__demo"
              >
                <img
                  className="eco-object"
                  src={picture(lesson.before)}
                  alt=""
                />
                <span className="eco-arrow" aria-hidden="true">
                  →
                </span>
                <img
                  className="eco-result"
                  src={picture(lesson.after)}
                  alt=""
                />
                <div className="eco-caption">
                  <span>{lesson.caption}</span>
                </div>
              </div>
            )
          ) : (
            <button
              type="button"
              className={`garden-ecology-workshop__target ${dragOver ? 'is-drag-over' : ''}`}
              disabled={pending}
              aria-label="Prevuci karticu ovdje ili potvrdi izbor"
              onClick={() => {
                if (selected !== null && !feedback) applyAnswer(selected)
              }}
              onDragOver={(event) => {
                if (!pending && event.dataTransfer.types.includes(mime)) {
                  event.preventDefault()
                  event.dataTransfer.dropEffect = 'copy'
                  setDragOver(true)
                }
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={drop}
            >
              {chosen ? (
                <img
                  className="garden-ecology-workshop__sample"
                  src={picture(chosen)}
                  alt=""
                  draggable="false"
                />
              ) : (
                <span className="garden-ecology-workshop__marker">＋</span>
              )}
              <span className="garden-ecology-workshop__target-label">
                {dragOver
                  ? 'Pusti ovdje'
                  : chosen
                    ? 'Potvrdi izbor'
                    : 'Prevuci odgovor ovdje'}
              </span>
            </button>
          )}
        </div>
        <p
          className={`garden-ecology-workshop__feedback ${damaged ? 'eco-warning-feedback' : ''}`}
          role="status"
        >
          {status}
        </p>
        {repairing || restored ? (
          <div
            className="garden-ecology-workshop__cards eco-action-summary"
            aria-label="Napredak spašavanja"
          >
            {mission.actions.map(([label, icon], index) => (
              <div
                key={index}
                className={`eco-step-card ${rescue.done.includes(index) ? 'is-done' : ''}`}
              >
                <img src={picture(icon)} alt="" />
                <span>
                  {rescue.done.includes(index) ? '✓ ' : ''}
                  {label}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div
            className="garden-ecology-workshop__cards"
            aria-label="Izaberi odgovor"
          >
            {currentOptions.map(({ label, icon }, index) => (
              <button
                key={index}
                type="button"
                className={`garden-ecology-workshop__card ${currentSelection === index ? (solved ? 'is-correct' : currentWrong ? 'is-wrong' : 'is-selected') : ''} ${(rescueQuestion ? rescueHelp && index === mission.correct : help && index === quest.activity.correctIndex) ? 'is-guided' : ''}`}
                aria-pressed={currentSelection === index}
                disabled={pending || solved}
                draggable={!pending && !solved && !rescue}
                onClick={() =>
                  rescueQuestion
                    ? send({ type: 'select', index })
                    : onSelect(index)
                }
                onDragStart={(event) => {
                  event.dataTransfer.setData(mime, String(index))
                  event.dataTransfer.effectAllowed = 'copy'
                  const image = event.currentTarget.querySelector('img')
                  if (image && event.dataTransfer.setDragImage)
                    event.dataTransfer.setDragImage(
                      image,
                      image.width / 2,
                      image.height / 2,
                    )
                }}
                onDragEnd={() => setDragOver(false)}
              >
                <img src={picture(icon)} alt="" draggable="false" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}
        <div className="garden-ecology-workshop__footer">
          <button
            type="button"
            className="garden-ecology-workshop__primary"
            disabled={
              pending ||
              repairing ||
              (!restored && !solved && currentSelection === null)
            }
            onClick={verify}
          >
            {pending
              ? 'Provjeravamo…'
              : repairing
                ? 'Završi korake na livadi'
                : restored
                  ? 'Vrati se na pitanje ✓'
                  : rescueQuestion
                    ? 'Spasimo prirodu ✓'
                    : solved
                      ? quest.position === 10
                        ? 'Završi avanturu ✓'
                        : 'Nastavi ✓'
                      : 'Provjeri ✓'}
          </button>
          {rescueQuestion ? (
            <div className="garden-ecology-workshop__actions">
              <button type="button" onClick={() => setRescueHelp(true)}>
                💡 Pomoć
              </button>
            </div>
          ) : rescue ? null : solved ? (
            <div className="garden-ecology-workshop__actions">
              <button
                type="button"
                onClick={() => setExperimentRun((value) => value + 1)}
              >
                ↻ Ponovi prikaz
              </button>
            </div>
          ) : (
            <div className="garden-ecology-workshop__actions">
              <button
                type="button"
                disabled={pending || selected === null}
                onClick={onReset}
              >
                Ponovi
              </button>
              <button type="button" disabled={pending} onClick={onHelp}>
                💡 Pomoć
              </button>
            </div>
          )}
          <div
            className="garden-ecology-workshop__progress"
            aria-label="Napredak radionice"
          >
            {quests.map((item) => (
              <span
                key={item.id}
                className={`${completedIds.includes(item.id) ? 'is-done' : ''} ${item.id === quest.id ? 'is-current' : ''}`}
              >
                {completedIds.includes(item.id) ? '✓' : item.position}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
