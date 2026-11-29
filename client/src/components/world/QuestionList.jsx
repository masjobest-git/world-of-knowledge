
import { useEffect, useState } from 'react'

import { getQuestions } from '../../services/api'

export default function QuestionList({ mission, onBack }) {
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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

  return (
    <section className="world-section">
      <button className="world-back" onClick={onBack}>
        ← Nazad na misije
      </button>

      <h2>{mission.title}</h2>
      <p>{mission.description}</p>

      {loading && <p role="status">Učitavanje pitanja...</p>}

      {error && (
        <p className="world-error" role="alert">{error}</p>
      )}

      <div className="question-list">
        {questions.map((question) => (
          <article key={question.id} className="question-card">
            <div className="question-header">
              <span>Pitanje {question.position}</span>
              <span>{question.points} poena</span>
            </div>

            <h3>{question.text}</h3>

            <div className="answer-grid">
              {question.answers.map((answer) => (
                <div key={answer.id} className="answer-option">
                  {answer.text}
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
