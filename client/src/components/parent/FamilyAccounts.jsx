import { useEffect, useRef, useState } from 'react'
import {
  cancelFamilyRequest,
  createFamilyCode,
  getFamilyOverview,
  redeemFamilyCode,
  revokeFamilyLink,
} from '../../services/api.js'
import { formatFamilyExpiry, isFamilyCode } from '../../utils/familyAccounts.js'
import GameButton from '../ui/GameButton'
import './FamilyAccounts.css'

const actionLabels = {
  create: 'Generiši kod',
  redeem: 'Pošalji zahtjev',
  cancel: 'Poništi zahtjev ili kod',
  revoke: 'Ukloni vezu',
}

function errorMessage(error) {
  if (error.status === 401) return 'Sesija je istekla. Prijavite se ponovo.'
  if (error.status === 403)
    return 'Pristup nije dozvoljen ili lozinka nije ispravna.'
  if (error.status === 429) return 'Previše zahtjeva. Pokušajte kasnije.'
  if (error.status === 409)
    return 'Veza ili zahtjev već postoji, ili nije dozvoljen za ovaj nalog.'
  if (error.status === 400 || error.status === 404)
    return 'Kod ili zahtjev nije ispravan, više ne postoji ili je istekao.'
  return 'Zahtjev nije potvrđen. Osvježite pregled prije ponovnog pokušaja.'
}

function RelationshipList({ rows, pending, busy, onAction }) {
  if (!rows.length)
    return (
      <p className="parent-report__muted">
        {pending ? 'Nema zahtjeva na čekanju.' : 'Nema povezanih naloga.'}
      </p>
    )
  return (
    <div className="family-accounts__list">
      {rows.map((row) => (
        <div className="family-accounts__row" key={row.id}>
          <div>
            <strong>{row.username}</strong>
            <p className="parent-report__muted">
              {row.role === 'guardian' ? 'Dječji nalog' : 'Roditeljski nalog'} ·{' '}
              {pending ? 'Čeka provjeru i odobrenje' : 'Odobrena veza'}
            </p>
            {pending && (
              <small>Zahtjev važi do {formatFamilyExpiry(row.expiresAt)}</small>
            )}
          </div>
          <GameButton
            variant="secondary"
            size="small"
            disabled={busy}
            onClick={() =>
              onAction({
                type: pending ? 'cancel' : 'revoke',
                id: row.id,
                username: row.username,
              })
            }
          >
            {pending ? 'Poništi' : 'Ukloni'}
          </GameButton>
        </div>
      ))}
    </div>
  )
}

export default function FamilyAccounts({ role, onProgress }) {
  const [overview, setOverview] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [revision, setRevision] = useState(0)
  const [action, setAction] = useState(null)
  const [invitation, setInvitation] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const locked = useRef(false)
  const formRef = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    getFamilyOverview(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setOverview(data)
      },
      (failure) => {
        if (!controller.signal.aborted) setLoadError(errorMessage(failure))
      },
    )
    return () => controller.abort()
  }, [revision])

  useEffect(() => {
    if (!invitation) return
    const timeout = window.setTimeout(
      () => setInvitation(null),
      Math.max(0, Date.parse(invitation.expiresAt) - Date.now()),
    )
    return () => window.clearTimeout(timeout)
  }, [invitation])

  useEffect(() => {
    if (action && overview) formRef.current?.querySelector('input')?.focus()
  }, [action, overview])

  function refresh() {
    setOverview(null)
    setLoadError('')
    setRevision((value) => value + 1)
  }

  function choose(next) {
    setAction(next)
    setError('')
    setMessage('')
    setInvitation(null)
  }

  async function submit(event) {
    event.preventDefault()
    if (!action || locked.current) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const password = fields.get('password')
    const code = String(fields.get('code') || '').trim()
    if (action.type === 'redeem' && !isFamilyCode(code)) {
      setError('Unesite cijeli kod od 24 znaka.')
      return
    }
    form.reset()
    locked.current = true
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (action.type === 'create') {
        setInvitation(await createFamilyCode(password))
        setMessage(
          'Kod je kreiran. Podijelite ga samo sa roditeljem ili starateljem.',
        )
      } else if (action.type === 'redeem') {
        await redeemFamilyCode(code, password)
        setMessage(
          'Zahtjev je poslat. Pristup izvještaju nije odobren dok administrator ne provjeri ovlašćenje.',
        )
      } else if (action.type === 'cancel') {
        await cancelFamilyRequest(action.id, password)
        setMessage('Zahtjev ili kod je poništen.')
      } else {
        await revokeFamilyLink(action.id, password)
        setMessage('Veza je uklonjena. Pristup izvještaju više nije odobren.')
      }
      setAction(null)
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      locked.current = false
      setBusy(false)
      refresh()
    }
  }

  const visibleCode =
    invitation &&
    overview?.openCode?.expiresAt === invitation.expiresAt &&
    overview.enabled
  const hasGuardianRole = role === 'guardian'
  return (
    <div className="family-accounts">
      <section className="parent-report__section">
        <h3>Moja porodica</h3>
        <p>
          {hasGuardianRole
            ? 'Pratite učenje kroz odobrene porodične veze. Svako koristi svoj nalog i svoju lozinku.'
            : 'Ovdje možeš povezati svoj nalog sa roditeljem ili starateljem.'}
        </p>
        <GameButton
          variant="secondary"
          size="small"
          disabled={busy}
          onClick={() => {
            choose(null)
            refresh()
          }}
        >
          Osvježi veze
        </GameButton>
      </section>
      {message && (
        <p className="family-accounts__notice" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="parent-report__error" role="alert">
          {error}
        </p>
      )}
      {loadError && (
        <p className="parent-report__error" role="alert">
          {loadError}
        </p>
      )}
      {!overview && !loadError && (
        <p role="status">Učitavamo porodične veze...</p>
      )}
      {overview && (
        <>
          {!overview.enabled && (
            <p className="family-accounts__notice">
              Novo povezivanje i izvještaji trenutno nijesu dostupni. Postojeće
              veze možete ukloniti.
            </p>
          )}
          <section className="parent-report__section">
            <h3>Povezani nalozi</h3>
            <RelationshipList
              rows={overview.links}
              busy={busy}
              onAction={choose}
            />
            {overview.enabled && hasGuardianRole && onProgress && (
              <GameButton
                variant="success"
                size="small"
                disabled={busy}
                onClick={onProgress}
              >
                Pregled napretka djece
              </GameButton>
            )}
          </section>
          <section className="parent-report__section">
            <h3>Zahtjevi na čekanju</h3>
            <RelationshipList
              rows={overview.pending}
              pending
              busy={busy}
              onAction={choose}
            />
          </section>
          <section className="parent-report__section">
            <h3>Povezivanje naloga</h3>
            <p>
              {hasGuardianRole
                ? 'Unesite kod sa dječjeg naloga. Za svako dijete pošaljite poseban zahtjev.'
                : 'Generiši kod i podijeli ga samo sa svojim roditeljem ili starateljem.'}
            </p>
            <p className="parent-report__muted">
              Kod važi 15 minuta i može se iskoristiti samo jednom.
              Administrator mora nezavisno provjeriti roditeljsko ovlašćenje
              prije odobravanja.
            </p>
            <div className="family-accounts__actions">
              {hasGuardianRole ? (
                <GameButton
                  variant="gold"
                  size="small"
                  disabled={busy || !overview.enabled}
                  onClick={() => choose({ type: 'redeem' })}
                >
                  Unesi kod djeteta
                </GameButton>
              ) : (
                <GameButton
                  variant="success"
                  size="small"
                  disabled={busy || !overview.enabled}
                  onClick={() => choose({ type: 'create' })}
                >
                  Generiši kod
                </GameButton>
              )}
            </div>
            {!hasGuardianRole && overview.openCode && (
              <div className="family-accounts__code">
                <p>
                  {visibleCode
                    ? 'Jednokratni kod'
                    : 'Postoji aktivan kod. Za prikaz novog generišite drugi kod.'}
                </p>
                {visibleCode && (
                  <output className="family-accounts__token">
                    {invitation.code}
                  </output>
                )}
                <small>
                  Važi do {formatFamilyExpiry(overview.openCode.expiresAt)}
                </small>
                <GameButton
                  variant="secondary"
                  size="small"
                  disabled={busy}
                  onClick={() =>
                    choose({ type: 'cancel', id: overview.openCode.id })
                  }
                >
                  Poništi kod
                </GameButton>
              </div>
            )}
          </section>
          {action && (
            <form
              ref={formRef}
              className="parent-report__section family-accounts__form"
              onSubmit={submit}
              key={`${action.type}-${action.id || ''}`}
            >
              <h3>{actionLabels[action.type]}</h3>
              {action.username && (
                <p>
                  Nalog: <strong>{action.username}</strong>
                </p>
              )}
              {action.type === 'revoke' && (
                <p>
                  Uklanjanje veze ukida roditeljski pristup statistici. Napredak
                  u igrici ostaje sačuvan.
                </p>
              )}
              {action.type === 'create' && (
                <p>Novi kod poništava prethodni neiskorišćeni kod.</p>
              )}
              {action.type === 'redeem' && (
                <label>
                  Kod dječjeg naloga
                  <input
                    name="code"
                    type="text"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={24}
                    required
                    disabled={busy}
                  />
                </label>
              )}
              <label>
                Lozinka vašeg naloga
                <input
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  required
                  maxLength={4096}
                  disabled={busy}
                />
              </label>
              <div className="family-accounts__actions">
                <GameButton
                  type="submit"
                  variant="success"
                  size="small"
                  disabled={
                    busy ||
                    (!overview.enabled &&
                      ['create', 'redeem'].includes(action.type))
                  }
                >
                  {busy ? 'Obrađujemo...' : actionLabels[action.type]}
                </GameButton>
                <GameButton
                  variant="secondary"
                  size="small"
                  disabled={busy}
                  onClick={() => choose(null)}
                >
                  Odustani
                </GameButton>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  )
}
