import { useEffect, useState } from 'react'
import { getHealthStatus } from './services/api'
import './App.css'

function App() {
  const [health, setHealth] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getHealthStatus()
      .then(setHealth)
      .catch(error => setError(error.message))
  }, [])

  return (
    <main className="app">
      <h1>World of Knowledge</h1>
      <p>Learn. Explore. Discover.</p>

      <div className="system-status">
        <p>Frontend: Connected</p>

        {health && (
          <>
            <p>Backend: Connected</p>
            <p>Database: {health.database}</p>
          </>
        )}

        {!health && !error && (
          <p>Connecting to server...</p>
        )}

        {error && (
          <p className="error">{error}</p>
        )}
      </div>
    </main>
  )
}

export default App