import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import FamilyAccounts from './FamilyAccounts.jsx'
import './ParentDashboard.css'

export default function ChildFamilyDialog({ onClose }) {
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])
  return createPortal(
    <dialog
      ref={dialog}
      className="parent-report"
      aria-labelledby="child-family-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <header className="parent-report__header">
        <div>
          <p className="parent-report__eyebrow">Svijet znanja</p>
          <h2 id="child-family-title">Moja porodica</h2>
          <p>Poveži svoj nalog sa roditeljem ili starateljem.</p>
        </div>
        <button
          type="button"
          className="parent-report__close"
          aria-label="Zatvori porodični panel"
          onClick={onClose}
        >
          ×
        </button>
      </header>
      <FamilyAccounts role="player" />
    </dialog>,
    document.body,
  )
}
