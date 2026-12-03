import { useEffect, useRef, useState } from 'react'

import { useAuth } from './context/AuthContext'
import LoginForm from './components/auth/LoginForm'
import RegisterForm from './components/auth/RegisterForm'
import AuthLayout from './components/auth/AuthLayout'
import HomePage from './components/home/HomePage'
import GameDashboard from './components/dashboard/GameDashboard'
import { createScenePreparation } from './utils/scenePreparation.js'
import { prepareHomeEntry, prepareWorldEntry } from './utils/entryAssets.js'

import './App.css'

export default function App() {
  const {
    user,
    loading,
    isAuthenticated,
    isGuest,
    authError,
    logout,
    continueAsGuest,
    exitGuestMode,
  } = useAuth()

  const [activeForm, setActiveForm] = useState('login')
  const [error, setError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)
  const [showHome, setShowHome] = useState(true)
  const [fromHome, setFromHome] = useState(false)
  const [guestEntry, setGuestEntry] = useState(false)
  const [revision, setRevision] = useState(0)
  const [homeResult, setHomeResult] = useState(null)
  const [worldResult, setWorldResult] = useState(null)
  const [returning, setReturning] = useState(false)
  const [homePreparation] = useState(createScenePreparation)
  const [worldPreparation] = useState(createScenePreparation)
  const returnRequest = useRef(null)
  const account = isGuest ? 'guest' : isAuthenticated ? `user-${user.id}` : null
  const worldKey = !showHome && account ? `${account}:${revision}` : null
  const world = worldKey && worldResult?.key === worldKey ? worldResult : null
  const waitingForWorld = Boolean(worldKey && !world?.data)

  useEffect(() => {
    let active = true
    homePreparation.prepare('home', prepareHomeEntry).then(
      (images) => {
        if (active) setHomeResult({ images })
      },
      () => {
        if (active) setHomeResult({ error: true })
      },
    )
    return () => {
      active = false
    }
  }, [homePreparation])

  useEffect(() => {
    if (!worldKey) return
    let active = true
    worldPreparation
      .prepare(worldKey, () => prepareWorldEntry(isGuest))
      .then(
        (data) => {
          if (active) setWorldResult({ key: worldKey, data })
        },
        () => {
          if (active) setWorldResult({ key: worldKey, error: true })
        },
      )
    return () => {
      active = false
    }
  }, [worldKey, worldPreparation, isGuest])

  async function handleLogout() {
    if (returnRequest.current) return
    setError('')
    setLoggingOut(true)

    try {
      const images = await homePreparation.prepare('home', prepareHomeEntry)
      await logout()
      setHomeResult({ images })
      worldPreparation.clear()
      setWorldResult(null)
      setActiveForm('login')
      setShowHome(true)
      setFromHome(false)
    } catch (error) {
      setError(error.message)
    } finally {
      setLoggingOut(false)
    }
  }

  function handlePlay() {
    if (waitingForWorld || returning) return
    setGuestEntry(false)
    setFromHome(Boolean(account))
    setRevision((value) => value + 1)
    setShowHome(false)
  }

  function handleGuestPlay() {
    if (waitingForWorld || returning) return
    setGuestEntry(true)
    setFromHome(true)
    setRevision((value) => value + 1)
    continueAsGuest()
    setShowHome(false)
  }

  async function handleHome() {
    if (returnRequest.current || loggingOut) return
    const request = {}
    returnRequest.current = request
    setReturning(true)
    setError('')
    try {
      const images = await homePreparation.prepare('home', prepareHomeEntry)
      if (returnRequest.current !== request) return
      setHomeResult({ images })
      worldPreparation.clear()
      setWorldResult(null)
      setShowHome(true)
      setFromHome(false)
    } catch {
      if (returnRequest.current === request) {
        setError('Početna stranica nije spremna. Pokušaj ponovo.')
      }
    } finally {
      if (returnRequest.current === request) {
        returnRequest.current = null
        setReturning(false)
      }
    }
  }

  function handleRegister() {
    if (returnRequest.current || loggingOut) return
    worldPreparation.clear()
    setWorldResult(null)
    setFromHome(false)
    exitGuestMode()
    setActiveForm('register')
  }

  function retryWorld() {
    worldPreparation.clear()
    setRevision((value) => value + 1)
  }

  if (authError || homeResult?.error) {
    return (
      <main className="app">
        <section className="welcome-card">
          <p className="app-error" role="alert">
            {authError || 'Početna stranica nije učitana.'}
          </p>
          <button onClick={() => window.location.reload()}>
            Pokušaj ponovo
          </button>
        </section>
      </main>
    )
  }

  if (loading || !homeResult?.images) {
    return (
      <main className="app">
        <p role="status">Pripremamo tvoju avanturu...</p>
      </main>
    )
  }

  const keepHome = showHome || (fromHome && waitingForWorld)
  const preparationNotice = waitingForWorld ? (
    <aside
      className={`entry-notice${world?.error ? '' : ' entry-notice--pending'}`}
      aria-label="Priprema svijeta"
    >
      {world?.error ? (
        <>
          <p role="alert">Svijet nije spreman. Pokušaj ponovo.</p>
          <button onClick={retryWorld}>Pokušaj ponovo</button>
          <button onClick={handleHome}>Nazad</button>
        </>
      ) : (
        <p role="status">Pripremamo tvoj svijet...</p>
      )}
    </aside>
  ) : null

  if (keepHome) {
    return (
      <>
        <HomePage
          onPlay={handlePlay}
          onGuest={handleGuestPlay}
          isAuthenticated={isAuthenticated}
          isGuest={isGuest && !(guestEntry && waitingForWorld)}
        />
        {preparationNotice}
      </>
    )
  }

  if (!isAuthenticated && !isGuest) {
    return (
      <AuthLayout onBack={handleHome}>
        {error && <p role="alert">{error}</p>}
        {activeForm === 'register' ? (
          <RegisterForm onLogin={() => setActiveForm('login')} />
        ) : (
          <LoginForm onRegister={() => setActiveForm('register')} />
        )}
      </AuthLayout>
    )
  }

  if (waitingForWorld) {
    return <main className="app">{preparationNotice}</main>
  }

  return (
    <GameDashboard
      key={worldKey}
      user={user}
      isGuest={isGuest}
      prepared={world.data}
      onHome={handleHome}
      onLogout={handleLogout}
      onRegister={handleRegister}
      loggingOut={loggingOut}
      error={error}
    />
  )
}
