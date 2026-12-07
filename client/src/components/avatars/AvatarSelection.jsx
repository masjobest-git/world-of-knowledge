import { useEffect, useRef, useState } from 'react'
import { AVATARS, COMPANIONS } from './avatarAssets'
import './AvatarSelection.css'

export default function AvatarSelection({
  initial,
  onSave,
  onClose,
  saving,
  error,
}) {
  const [draft, setDraft] = useState(initial)
  const dialog = useRef(null)
  const avatar = AVATARS.find((item) => item.id === draft.avatar)
  const companion = COMPANIONS.find((item) => item.id === draft.companion)

  useEffect(() => {
    const element = dialog.current
    if (!element.open) element.showModal()
    return () => {
      if (element.open) element.close()
    }
  }, [])

  function choose(field, value) {
    setDraft((previous) => ({ ...previous, [field]: value }))
  }

  function renderChoices(items, field, title) {
    return (
      <fieldset className="wok-avatar-picker__group" disabled={saving}>
        <legend>{title}</legend>
        <div className="wok-avatar-picker__options">
          {items.map((item) => (
            <label className="wok-avatar-picker__option" key={item.id}>
              <input
                type="radio"
                name={field}
                value={item.id}
                checked={draft[field] === item.id}
                onChange={() => choose(field, item.id)}
              />
              <img src={item.image} alt="" draggable="false" />
              <strong>{item.label}</strong>
              <span aria-hidden="true">
                {draft[field] === item.id ? '✓' : ''}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    )
  }

  return (
    <dialog
      className="wok-avatar-picker"
      ref={dialog}
      aria-labelledby="wok-avatar-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!saving) onClose()
      }}
    >
      <header className="wok-avatar-picker__title">
        <h2 id="wok-avatar-title">Pripremi se za avanturu!</h2>
        <p>Tvoj istraživač. Tvoj saputnik. Tvoj svijet znanja.</p>
      </header>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSave(draft)
        }}
      >
        <div className="wok-avatar-picker__groups">
          {renderChoices(AVATARS, 'avatar', 'Izaberi istraživača')}
          {renderChoices(COMPANIONS, 'companion', 'Izaberi saputnika')}
        </div>
        <section className="wok-avatar-picker__preview" aria-label="Tvoj tim">
          <img
            className="wok-avatar-picker__preview-avatar"
            src={avatar.image}
            alt={avatar.label}
          />
          <img
            className="wok-avatar-picker__preview-pet"
            src={companion.image}
            alt={companion.label}
          />
          <div>
            <strong>Tvoj avanturistički tim</strong>
            <p>
              {avatar.label} i {companion.label.toLocaleLowerCase('sr-Latn')}
            </p>
          </div>
        </section>
        {error && (
          <p className="wok-avatar-picker__error" role="alert">
            {error}
          </p>
        )}
        <footer className="wok-avatar-picker__actions">
          <button type="button" onClick={onClose} disabled={saving}>
            Kasnije
          </button>
          <button type="submit" disabled={saving}>
            {saving ? 'Čuvanje…' : 'Potvrdi izbor ✓'}
          </button>
        </footer>
        <p className="wok-avatar-picker__note">
          Izbor možeš besplatno promijeniti klikom na svoj portret.
        </p>
      </form>
    </dialog>
  )
}
