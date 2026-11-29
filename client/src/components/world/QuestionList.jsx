import { useEffect, useState } from 'react'

import GameButton from '../ui/GameButton'
import GameIcon from '../ui/GameIcon'

import { getQuestions } from '../../services/api'

import lynx from '../../assets/characters/lynx.webp'

const answerLetters = ['A', 'B', 'C', 'D']

export default function QuestionList({ mission, onBack }) {
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState({})
  const [completed, setCompleted] = useState(false)

  const currentQuestion = questions[currentIndex]
  const selectedAnswer = selectedAnswers[currentQuestion?.id]

  const answeredCount = Object.keys(selectedAnswers).length

  useEffect(() => {
    let active = true

    getQuestions(mission.id)
      .then((data) => {
        if (active) {
          setQuestions(data.questions)
        }
      })
      .catch(() => {
        if (active) {
          setError('Učitavanje pitanja nije uspjelo.')
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [mission.id])

  function handleSelectAnswer(answerId) {
    setSelectedAnswers((previous) => ({
      ...previous,
      [currentQuestion.id]: answerId,
    }))
  }

  function handleNextQuestion() {
    if (selectedAnswer == null) {
      return
    }

    if (currentIndex === questions.length - 1) {
      setCompleted(true)
      return
    }

    setCurrentIndex((previous) => previous + 1)
  }

  function handlePreviousQuestion() {
    setCurrentIndex((previous) => Math.max(0, previous - 1))
  }

  function handleRestart() {
    setCurrentIndex(0)
    setSelectedAnswers({})
    setCompleted(false)
  }

  if (completed) {
    return (
      <section className="world-section">
        <div className="mission-complete">
          <GameIcon name="check" size="xlarge" />

          <img className="mission-complete__guide" src={lynx} alt="Ris vodič" />

          <h2>Bravo, istraživaču!</h2>

          <p>Stigao si do kraja svih pitanja.</p>

          <div className="mission-complete__summary">
            <span>Odgovorena pitanja</span>

            <strong>
              {answeredCount} / {questions.length}
            </strong>
          </div>

          <p className="mission-complete__note">
            Odgovori još nijesu ocijenjeni. Bodovanje trenutno nije dostupno.
          </p>

          <div className="mission-complete__actions">
            <GameButton variant="success" onClick={onBack}>
              Nazad na misije
            </GameButton>

            <GameButton variant="secondary" onClick={handleRestart}>
              Pokušaj ponovo
            </GameButton>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="world-section question-section">
      <div className="world-toolbar">
        <GameButton variant="secondary" size="small" onClick={onBack}>
          ← Nazad na misije
        </GameButton>
      </div>

      <header className="world-heading">
        <h2>{mission.title}</h2>

        <p>{mission.description}</p>
      </header>

      {loading && (
        <p className="world-status" role="status">
          Pripremamo pitanja...
        </p>
      )}

      {error && (
        <p className="world-error" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && !questions.length && (
        <p className="world-status">Ova misija još nema pitanja.</p>
      )}

      {currentQuestion && (
        <>
          <div className="question-progress">
            <div className="question-progress__heading">
              <strong>
                Pitanje {currentIndex + 1} od {questions.length}
              </strong>

              <span>Odgovoreno: {answeredCount}</span>
            </div>

            <progress
              className="question-progress__bar"
              value={answeredCount}
              max={questions.length}
              aria-label="Broj odgovorenih pitanja"
            />

            <div className="question-progress__steps">
              {questions.map((question, index) => (
                <span
                  key={question.id}
                  className={`question-progress__step ${
                    selectedAnswers[question.id] != null ? 'is-answered' : ''
                  } ${index === currentIndex ? 'is-current' : ''}`}
                >
                  {index + 1}
                </span>
              ))}
            </div>
          </div>

          <article className="question-card">
            <div className="question-header">
              <span>
                <GameIcon name="book" size="small" />
                Pitanje {currentIndex + 1}
              </span>

              <span>
                <GameIcon name="star" size="small" />
                {currentQuestion.points} poena
              </span>
            </div>

            <h3>{currentQuestion.text}</h3>

            <div
              className="answer-grid"
              role="group"
              aria-label="Ponuđeni odgovori"
            >
              {currentQuestion.answers.map((answer, index) => (
                <button
                  key={answer.id}
                  type="button"
                  className={`answer-option ${
                    selectedAnswer === answer.id ? 'is-selected' : ''
                  }`}
                  aria-pressed={selectedAnswer === answer.id}
                  onClick={() => handleSelectAnswer(answer.id)}
                >
                  <span className="answer-option__letter">
                    {answerLetters[index] || index + 1}
                  </span>

                  <span className="answer-option__text">{answer.text}</span>
                </button>
              ))}
            </div>
          </article>

          <div className="world-guide question-guide">
            <img src={lynx} alt="Ris vodič" />

            <div className="world-guide__message">
              <strong>Vjeruj u svoje znanje!</strong>

              <p>
                {selectedAnswer != null
                  ? 'Odgovor je izabran. Možeš ga promijeniti ili nastaviti dalje.'
                  : 'Pažljivo pročitaj pitanje i izaberi odgovor.'}
              </p>
            </div>
          </div>

          <div className="question-navigation">
            <GameButton
              variant="secondary"
              disabled={currentIndex === 0}
              onClick={handlePreviousQuestion}
            >
              ← Prethodno
            </GameButton>

            <GameButton
              variant="success"
              disabled={selectedAnswer == null}
              onClick={handleNextQuestion}
            >
              {currentIndex === questions.length - 1
                ? 'Završi pregled'
                : 'Sljedeće pitanje →'}
            </GameButton>
          </div>
        </>
      )}
    </section>
  )
}
