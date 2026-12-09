
import { lazy, Suspense, useEffect, useRef, useState } from 'react'

import { useAuth } from './context/AuthContext'
import LoginForm from './components/auth/LoginForm'
import RegisterForm from './components/auth/RegisterForm'
import AuthLayout from './components/auth/AuthLayout'
import HomePage from './components/home/HomePage'
import { createScenePreparation } from './utils/scenePreparation.js'
import { prepareHomeEntry, prepareWorldEntry } from './utils/entryAssets.js'
import { accountExperience } from './utils/accountExperience.js'
import logo from './assets/branding/logo.webp'
import blackCat from './assets/characters/black-cat.webp'

import './App.css'

const GameDashboard = lazy(() => import('./components/dashboard/GameDashboard'))
const ParentDashboard = lazy(() => import('./components/parent/ParentDashboard'))

function LoadingScreen() {
  return (
    <main className="app">
      <section className="loading-card" role="status" aria-live="polite">
        <img className="loading-logo" src={logo} alt="World of Knowledge" />
        <img className="loading-cat" src={blackCat} alt="Cicko" />

        <h2>Pripremamo tvoj svijet znanja...</h2>
        <p>Još samo trenutak i avantura počinje!</p>

        <div className="loading-track" aria-hidden="true">
          <div className="loading-progress" />
        </div>
      </section>
    </main>
  )
}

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

  const experience = accountExperience(user, isGuest)
  const isParent = experience === 'guardian'
  const isStaff = experience === 'staff'

  const account =
    experience === 'guest'
      ? 'guest'
      : experience === 'player'
        ? `user-${user.id}`
        : null

  const worldKey = !showHome && account ? `${account}:${revision}` : null
  const world = worldKey && worldResult?.key === worldKey ? worldResult : null
  const waitingForWorld = Boolean(worldKey && !world?.data)

  useEffect(() => {
    if (isParent || isStaff) return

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
  }, [homePreparation, isParent, isStaff])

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
      if (isParent || isStaff) {
        await logout()
      } else {
        const images = await homePreparation.prepare('home', prepareHomeEntry)
        await logout()
        setHomeResult({ images })
      }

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
    if (loading || waitingForWorld || returning) return

    setGuestEntry(false)
    setFromHome(Boolean(account))
    setRevision((value) => value + 1)
    setShowHome(false)
  }

  function handleGuestPlay() {
    if (loading || waitingForWorld || returning) return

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

  if (!loading && isParent) {
    return (
      <Suspense fallback={<LoadingScreen />}>
        <ParentDashboard
          key={user.id}
          username={user.username}
          onLogout={handleLogout}
          loggingOut={loggingOut}
          error={error}
        />
      </Suspense>
    )
  }

  if (!loading && (isStaff || experience === 'blocked')) {
    return (
      <main className="app">
        <section className="welcome-card">
          <h2>
            {isStaff ? 'Administratorski nalog' : 'Uloga naloga nije dostupna'}
          </h2>

          {isStaff && (
            <p>
              <a href="/admin/">Django administracija</a>
            </p>
          )}

          {error && <p role="alert">{error}</p>}

          <button disabled={loggingOut} onClick={handleLogout}>
            Odjavi se
          </button>
        </section>
      </main>
    )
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
          loading={loading}
        />

        {preparationNotice}
      </>
    )
  }

  if (loading || !homeResult?.images) {
    return <LoadingScreen />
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
    <Suspense fallback={<LoadingScreen />}>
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
    </Suspense>
  )
}
